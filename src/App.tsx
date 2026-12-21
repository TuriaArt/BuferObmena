import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Trash2, X, Check, Info, CheckCircle2 } from 'lucide-react';
import type { ClipItem, Settings, SourceId, ToastItem } from './types';
import { ACCENT_PRESETS } from './types';
import { DEFAULT_SETTINGS, buildInitialItems, getDemoPool, classifyText } from './data/initialData';
import { blobToResizedDataUrl, formatBytes } from './utils/screenshots';
import { copyTextOS, copyImageOS, readTextOS, isTauriRuntime } from './utils/clipboard';
import { configureSound, sounds } from './utils/sound';
import { captureScreenFrame, cropFrame, type ScreenFrame } from './utils/screenCapture';
import { APP_META } from './components/AppIcon';
import { Sidebar } from './components/Sidebar';
import { PreviewWindow } from './components/PreviewWindow';
import { SettingsWindow } from './components/SettingsWindow';
import { SnippingOverlay } from './components/SnippingOverlay';

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function delay(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

function invokeNative<T = unknown>(cmd: string, args?: Record<string, unknown>): Promise<T> | null {
  const internals = (window as Window & {
    __TAURI_INTERNALS__?: { invoke?: (c: string, a?: Record<string, unknown>) => Promise<unknown> };
  }).__TAURI_INTERNALS__;
  if (typeof internals?.invoke !== 'function') return null;
  return internals.invoke(cmd, args) as Promise<T>;
}

function hexToRgbString(hex: string): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const num = parseInt(full, 16);
  if (isNaN(num)) return '56, 189, 248';
  return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
}

function copyableText(item: ClipItem): string {
  if (item.kind === 'link') return item.url || item.text || item.title || '';
  if (item.kind === 'file') return item.text || (item.files || []).map((f) => f.name).join('\n');
  return item.text || item.title || '';
}

function shortPreviewText(s: string, max = 52) {
  const clean = s.replace(/\s+/g, ' ').trim();
  return clean.length > max ? clean.slice(0, max) + '…' : clean;
}

export function App() {
  // ---------------- Settings ----------------
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const raw = localStorage.getItem('steklo-settings-v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Settings>;
        const merged = { ...DEFAULT_SETTINGS, ...parsed };
        if (!('hotkey' in parsed)) {
          if (merged.maxHistory === 50) merged.maxHistory = DEFAULT_SETTINGS.maxHistory;
          merged.liveStream = false;
        }
        return merged;
      }
    } catch {
      // ignore corrupted storage
    }
    return DEFAULT_SETTINGS;
  });
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem('steklo-settings-v1', JSON.stringify(next));
      } catch {
        // storage unavailable — settings live for this session only
      }
      return next;
    });
  }, []);

  useEffect(() => {
    configureSound(settings.soundEnabled, settings.volume);
  }, [settings.soundEnabled, settings.volume]);

  // Mirror interface settings onto the native Tauri window.
  useEffect(() => {
    if (!isTauriRuntime()) return;
    invokeNative('steklo_set_always_on_top', { enabled: settings.alwaysOnTop })?.catch(() => {});
  }, [settings.alwaysOnTop]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    invokeNative('steklo_dock', { side: settings.dockSide })?.catch(() => {});
  }, [settings.dockSide]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    invokeNative('steklo_set_watch', { enabled: settings.watchClipboard })?.catch(() => {});
  }, [settings.watchClipboard]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    invokeNative<string>('steklo_set_hotkey', { shortcut: settings.hotkey })
      ?.then((active) => {
        if (typeof active === 'string') setActiveShortcut(active);
      })
      .catch(() => {});
  }, [settings.hotkey]);

  // ---------------- Items & persistence ----------------
  const [initialBundle] = useState<ClipItem[]>(() => (isTauriRuntime() ? [] : buildInitialItems(Date.now())));
  const [items, setItems] = useState<ClipItem[]>(() => {
    if (isTauriRuntime()) return [];
    try {
      const raw = sessionStorage.getItem('steklo-items-v2');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as ClipItem[];
      }
    } catch {
      // corrupted storage — fall back to demo data
    }
    return initialBundle;
  });
  const itemsRef = useRef(items);
  itemsRef.current = items;

  // Desktop build: history is stored on disk (%APPDATA%) and survives restarts.
  const historyLoadedRef = useRef(!isTauriRuntime());
  useEffect(() => {
    if (!isTauriRuntime()) return;
    invokeNative<string>('steklo_load_history')
      ?.then((raw) => {
        if (!raw) return;
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length) {
            setItems((prev) => (prev.length ? prev : (parsed as ClipItem[])));
          }
        } catch {
          // corrupted history file — start empty
        }
      })
      .catch(() => {})
      .finally(() => {
        historyLoadedRef.current = true;
      });
  }, []);

  const saveHistoryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!isTauriRuntime()) {
      try {
        sessionStorage.setItem('steklo-items-v2', JSON.stringify(items));
      } catch {
        // sessionStorage quota (~5 MB) exceeded by big screenshots: history still works in memory
      }
      return;
    }
    if (!historyLoadedRef.current) return;
    if (saveHistoryTimer.current) clearTimeout(saveHistoryTimer.current);
    saveHistoryTimer.current = setTimeout(() => {
      const capped = items.slice(0, Math.max(10, settingsRef.current.maxHistory));
      invokeNative('steklo_save_history', { content: JSON.stringify(capped) })?.catch(() => {});
    }, 700);
  }, [items]);

  useEffect(
    () => () => {
      if (saveHistoryTimer.current) clearTimeout(saveHistoryTimer.current);
    },
    [],
  );

  const initialIdsRef = useRef<Set<string>>(new Set(initialBundle.map((i) => i.id)));

  // ---------------- UI state ----------------
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const sidebarOpenRef = useRef(sidebarOpen);
  sidebarOpenRef.current = sidebarOpen;
  const [booting, setBooting] = useState(true);
  const [removingIds, setRemovingIds] = useState<Set<string>>(new Set());
  const [freshIds, setFreshIds] = useState<Set<string>>(new Set());
  const [nowTick, setNowTick] = useState(Date.now());

  const [previewId, setPreviewId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'look' | 'behavior' | 'privacy' | 'keys'>('look');
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [flash, setFlash] = useState(false);
  const [focusSearchSignal, setFocusSearchSignal] = useState(0);
  const [activeShortcut, setActiveShortcut] = useState(settings.hotkey);

  // Snipping: frame is captured first (browser picker), then the overlay opens on it
  const [snipFrame, setSnipFrame] = useState<ScreenFrame | null>(null);
  const snipFrameRef = useRef<ScreenFrame | null>(null);
  snipFrameRef.current = snipFrame;
  const [snippingOpen, setSnippingOpen] = useState(false);
  const snippingRef = useRef(false);
  snippingRef.current = snippingOpen;
  const snipBusyRef = useRef(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [copyFlash, setCopyFlash] = useState<string | null>(null);
  const toastTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const lastCopiedRef = useRef<{ value: string; at: number }>({ value: '', at: 0 });
  const isOwnCopy = useCallback((value: string) => {
    const last = lastCopiedRef.current;
    return !!value && last.value === value && Date.now() - last.at < 4000;
  }, []);

  // ---------------- Timers / cleanup ----------------
  useEffect(() => {
    const t1 = setTimeout(() => setBooting(false), 950);
    const t2 = setInterval(() => setNowTick(Date.now()), 30_000);
    return () => {
      clearTimeout(t1);
      clearInterval(t2);
    };
  }, []);

  useEffect(() => {
    const toastMap = toastTimers.current;
    const pending = timersRef.current;
    return () => {
      toastMap.forEach(clearTimeout);
      pending.forEach(clearTimeout);
    };
  }, []);

  // ---------------- Toasts ----------------
  const dismissToast = useCallback((id: string) => {
    const t = toastTimers.current.get(id);
    if (t) clearTimeout(t);
    toastTimers.current.delete(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (t: Omit<ToastItem, 'id'>) => {
      const id = uid();
      const item: ToastItem = { ...t, id };
      setToasts((prev) => [...prev.slice(-2), item]);
      if (t.duration !== 0) {
        const timeout = setTimeout(() => dismissToast(id), t.duration || 4200);
        toastTimers.current.set(id, timeout);
      }
    },
    [dismissToast]
  );

  const showCopyFlash = useCallback((msg: string) => {
    setCopyFlash(msg);
    setTimeout(() => setCopyFlash((cur) => (cur === msg ? null : cur)), 1900);
  }, []);

  // ---------------- Core push & notify ----------------
  const pushItem = useCallback(
    (data: Omit<ClipItem, 'id' | 'createdAt' | 'pinned'>, opts?: { fromLive?: boolean }) => {
      const s = settingsRef.current;
      if (s.ignoreSensitiveApps && data.sourceTitle && /(keepass|1password|bitwarden)/i.test(data.sourceTitle)) {
        pushToast({
          title: 'Запись пропущена по правилу приватности',
          message: `Источник «${data.sourceTitle}» исключён в настройках.`,
          tone: 'amber',
          duration: 3400,
        });
        return;
      }
      if (opts?.fromLive && itemsRef.current[0] && !itemsRef.current[0].pinned) {
        const top = itemsRef.current[0];
        if ((data.text && data.text === top.text) || (data.imageUrl && data.imageUrl === top.imageUrl)) return;
      }
      const newItem: ClipItem = { ...data, id: uid(), createdAt: Date.now(), pinned: false };
      setItems((prev) => {
        const merged = [newItem, ...prev];
        const pinned = merged.filter((i) => i.pinned);
        const unpinned = merged
          .filter((i) => !i.pinned)
          .sort((a, b) => b.createdAt - a.createdAt)
          .slice(0, Math.max(10, s.maxHistory - pinned.length));
        return [...pinned, ...unpinned];
      });

      setFreshIds((prev) => {
        const n = new Set(prev);
        n.add(newItem.id);
        return n;
      });
      const timer = setTimeout(() => {
        setFreshIds((prev) => {
          const n = new Set(prev);
          n.delete(newItem.id);
          return n;
        });
      }, 2400);
      timersRef.current.push(timer);

      if (!sidebarOpenRef.current) {
        if (!opts?.fromLive) {
          pushToast({
            title: 'Панель получила новый элемент',
            message: shortPreviewText(data.text || data.title || 'Изображение', 60),
            tone: 'info',
            actionLabel: 'Открыть',
            onAction: () => setSidebarOpen(true),
            duration: 4000,
          });
        }
      }
    },
    [pushToast]
  );

  const openSidebar = useCallback(() => {
    setSidebarOpen(true);
    sounds.open();
  }, []);

  const toggleSidebar = useCallback(() => {
    const next = !sidebarOpenRef.current;
    setSidebarOpen(next);
    if (next) sounds.open();
  }, []);

  // ---------------- Copy / delete / pin ----------------
  const handleCopyItem = useCallback(
    async (item: ClipItem) => {
      sounds.copy();
      if (item.kind === 'image' && item.imageUrl) {
        lastCopiedRef.current = { value: item.imageUrl, at: Date.now() };
        const ok = await copyImageOS(item.imageUrl);
        showCopyFlash(ok ? `Скопировано изображение · ${APP_META[item.app]?.name}` : 'Не удалось скопировать изображение в буфер ОС');
      } else {
        const text = copyableText(item);
        lastCopiedRef.current = { value: text, at: Date.now() };
        const ok = await copyTextOS(text);
        showCopyFlash(ok ? `Скопировано: ${shortPreviewText(text, 38)}` : 'Не удалось записать в буфер');
      }
    },
    [showCopyFlash]
  );

  const handleCopyTextAndSave = useCallback(
    async (text: string, title?: string, app: SourceId = 'clipboard') => {
      const trimmed = text.trim();
      if (!trimmed) return;
      lastCopiedRef.current = { value: trimmed, at: Date.now() };
      const copiedToOs = await copyTextOS(trimmed);
      sounds.copy();

      const cls = classifyText(trimmed);
      const hexMatch = trimmed.match(/^#([0-9a-fA-F]{6})$/);
      const isMapUrl = cls.kind === 'link' && !!cls.domain?.includes('maps');
      const isGithub = cls.kind === 'link' && !!cls.domain?.includes('github');
      const lineCount = trimmed.split('\n').length;
      const looksSensitive =
        settingsRef.current.ignoreSensitiveApps &&
        /(?:пароль|password|secret|api[_-]?key)\s*[:=]/i.test(trimmed);

      const sizeLabel =
        cls.kind === 'code'
          ? `${lineCount} ${plural(lineCount, 'строка', 'строки', 'строк')}`
          : `${trimmed.length} ${plural(trimmed.length, 'символ', 'символа', 'символов')}`;

      pushItem({
        kind: cls.kind,
        text: trimmed,
        sensitive: looksSensitive || undefined,
        title:
          title ||
          (cls.kind === 'link'
            ? isGithub
              ? 'Репозиторий GitHub'
              : isMapUrl
                ? 'Место на карте'
                : cls.domain
            : undefined),
        url: cls.url,
        domain: cls.domain,
        codeLang: cls.codeLang,
        colorHex: hexMatch ? trimmed.toLowerCase() : undefined,
        linkStyle: isGithub ? 'repo' : undefined,
        app,
        sourceTitle:
          app === 'notepad'
            ? 'Блокнот · только что скопировано'
            : app === 'explorer'
              ? 'Проводник'
              : app === 'edge'
                ? 'Microsoft Edge · выделено'
                : app === 'maps'
                  ? 'Яндекс Карты · интерактивная карта'
                  : app === 'clipboard'
                    ? 'Системный буфер (Ctrl+C / Ctrl+V)'
                    : title,
        sizeLabel,
      });
      showCopyFlash(
        copiedToOs
          ? 'Скопировано в «Стекло» и в буфер ОС'
          : 'Добавлено в «Стекло», но не удалось записать в буфер ОС'
      );
    },
    [pushItem, showCopyFlash]
  );

  const handleTogglePin = useCallback((id: string) => {
    const item = itemsRef.current.find((i) => i.id === id);
    sounds.pin();
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, pinned: !i.pinned } : i)));
    if (item?.pinned) {
      pushToast({
        title: 'Откреплено',
        message: 'Карточка возвращена в обычную историю.',
        tone: 'info',
        duration: 2200,
      });
    }
  }, [pushToast]);

  const handleDelete = useCallback(
    (id: string) => {
      const snapshot = itemsRef.current.find((i) => i.id === id);
      if (!snapshot) return;
      sounds.click();
      setRemovingIds((prev) => new Set(prev).add(id));
      const t = setTimeout(() => {
        setItems((prev) => prev.filter((i) => i.id !== id));
        setRemovingIds((prev) => {
          const n = new Set(prev);
          n.delete(id);
          return n;
        });
      }, 430);
      timersRef.current.push(t);

      pushToast({
        title: 'Удалено из истории',
        message: shortPreviewText(snapshot.title || snapshot.text || 'Элемент', 46),
        duration: 5000,
        actionLabel: 'Отменить',
        onAction: () => {
          setItems((prev) => (prev.some((p) => p.id === snapshot.id) ? prev : [snapshot, ...prev]));
        },
      });
    },
    [pushToast]
  );

  const handleClearAll = useCallback(() => {
    const all = itemsRef.current;
    const toRemove = settingsRef.current.clearIncludesPinned ? all : all.filter((i) => !i.pinned);
    setClearDialogOpen(false);
    if (toRemove.length === 0) {
      pushToast({ title: 'Незакреплённых элементов нет', message: 'Закреплённые карточки сохранены.', duration: 3200 });
      return;
    }
    sounds.clear();
    toRemove.forEach((it, idx) => {
      const t = setTimeout(() => {
        setRemovingIds((prev) => new Set(prev).add(it.id));
      }, idx * 20);
      timersRef.current.push(t);
    });
    const finishDelay = Math.min(1200, toRemove.length * 20) + 440;
    const fin = setTimeout(() => {
      const ids = new Set(toRemove.map((i) => i.id));
      setItems((prev) => prev.filter((i) => !ids.has(i.id)));
      setRemovingIds((prev) => {
        const n = new Set(prev);
        ids.forEach((id) => n.delete(id));
        return n;
      });
      pushToast({
        title: 'История очищена',
        message: `Удалено ${toRemove.length} ${plural(toRemove.length, 'элемент', 'элемента', 'элементов')}. Нажмите «Отменить», чтобы вернуть.`,
        tone: 'amber',
        duration: 7000,
        actionLabel: 'Отменить',
        onAction: () => {
          setItems((prev) => {
            const existing = new Set(prev.map((p) => p.id));
            const restored = toRemove.filter((i) => !existing.has(i.id));
            return [...prev, ...restored];
          });
          showCopyFlash('История восстановлена');
        },
      });
    }, finishDelay);
    timersRef.current.push(fin);
  }, [pushToast, showCopyFlash]);

  // ---------------- Simulated stream (demo data, clearly labelled in settings) ----------------
  const poolRef = useRef<ReturnType<typeof getDemoPool>>([]);
  const poolIdxRef = useRef(0);

  const nextDemoTemplate = useCallback(() => {
    if (poolRef.current.length === 0 || poolIdxRef.current >= poolRef.current.length) {
      const fresh = getDemoPool();
      for (let i = fresh.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [fresh[i], fresh[j]] = [fresh[j], fresh[i]];
      }
      poolRef.current = fresh;
      poolIdxRef.current = 0;
    }
    const tpl = poolRef.current[poolIdxRef.current];
    poolIdxRef.current += 1;
    return tpl;
  }, []);

  const simulateCopyNow = useCallback(() => {
    const tpl = nextDemoTemplate();
    pushItem({ ...tpl }, { fromLive: false });
    sounds.incoming();
  }, [nextDemoTemplate, pushItem]);

  useEffect(() => {
    if (!settings.liveStream) return;
    const id = setInterval(() => {
      if (document.visibilityState !== 'visible' || snippingRef.current) return;
      const tpl = nextDemoTemplate();
      pushItem({ ...tpl }, { fromLive: true });
      sounds.incoming();
    }, settings.liveInterval * 1000);
    return () => clearInterval(id);
  }, [settings.liveStream, settings.liveInterval, nextDemoTemplate, pushItem]);

  // ---------------- Snipping: real screen frame -> frozen selection -> crop ----------------
  const startSnipping = useCallback(async () => {
    if (snipBusyRef.current || snippingRef.current) return;
    snipBusyRef.current = true;

    const wasOpen = sidebarOpenRef.current;
    const hideForCapture = settingsRef.current.excludeSidebarFromSnip && wasOpen;
    if (hideForCapture) {
      setSidebarOpen(false);
      await delay(380);
    }

    pushToast({
      title: 'Выберите экран или окно',
      message: 'Браузер покажет окно выбора: весь экран, окно или вкладка. Снимок делается только после вашего подтверждения.',
      tone: 'info',
      duration: 4500,
    });

    let frame: ScreenFrame | null = null;
    try {
      frame = await captureScreenFrame();
    } catch {
      frame = null;
    } finally {
      if (hideForCapture && wasOpen) setSidebarOpen(true);
      snipBusyRef.current = false;
    }

    if (!frame) {
      pushToast({
        title: 'Снимок отменён',
        message: 'Выбор экрана закрыт без подтверждения — запись в историю не создана.',
        tone: 'amber',
        duration: 3600,
      });
      return;
    }

    setSnipFrame(frame);
    setSnippingOpen(true);
    sounds.open();
  }, [pushToast]);

  const handleSnipCancel = useCallback(() => {
    setSnippingOpen(false);
    setSnipFrame(null);
  }, []);

  const handleSnipCapture = useCallback(
    async (rect: { x: number; y: number; w: number; h: number }) => {
      const frame = snipFrameRef.current;
      setSnippingOpen(false);
      setSnipFrame(null);
      if (!frame) return;

      setFlash(true);
      sounds.shutter();
      setTimeout(() => setFlash(false), 440);

      let result;
      try {
        result = await cropFrame(frame.url, rect, 1400);
      } catch {
        showCopyFlash('Не удалось вырезать область');
        return;
      }

      const isFullFrame = rect.w >= window.innerWidth - 2 && rect.h >= window.innerHeight - 2;
      pushItem({
        kind: 'image',
        title: frame.demo
          ? 'Демо-снимок (нет доступа к экрану)'
          : isFullFrame
            ? 'Снимок всего экрана'
            : `Снимок области ${result.width} × ${result.height}`,
        imageUrl: result.dataUrl,
        imageKind: 'screenshot',
        width: result.width,
        height: result.height,
        sizeLabel: `${result.width} × ${result.height} · ${formatBytes(result.bytes)}`,
        app: 'snipping',
        sourceTitle: frame.demo ? 'Ножницы · демо-кадр' : 'Ножницы · реальный снимок экрана',
      });
      copyImageOS(result.dataUrl).catch(() => {});
      openSidebar();
      showCopyFlash(
        frame.demo ? 'Демо-снимок добавлен (настоящий экран не был выбран)' : 'Снимок сделан и уже в начале истории'
      );
    },
    [openSidebar, pushItem, showCopyFlash]
  );

  // ---------------- Real OS clipboard (where the browser allows it) ----------------
  const handleExternalText = useCallback(
    (text: string, app: SourceId = 'clipboard', title?: string) => {
      handleCopyTextAndSave(text, title, app);
    },
    [handleCopyTextAndSave]
  );

  const readRealClipboard = useCallback(async () => {
    try {
      // Explicit on-demand native read; no background polling in version 0.1.0.
      const nativeText = await readTextOS();
      if (nativeText && nativeText.trim()) {
        handleExternalText(nativeText, 'clipboard');
        openSidebar();
        pushToast({ title: 'Текст прочитан из буфера Windows', message: shortPreviewText(nativeText, 70), tone: 'success' });
        return;
      }
      const navClip = navigator.clipboard as Clipboard & { read?: () => Promise<ClipboardItem[]> };
      if (navClip && typeof navClip.read === 'function') {
        const itemsArr = await navClip.read();
        let addedAny = false;
        for (const ci of itemsArr) {
          const imgType = ci.types.find((t) => t.startsWith('image/'));
          if (imgType) {
            const blob = await ci.getType(imgType);
            const r = await blobToResizedDataUrl(blob, 1400, 'image/jpeg', 0.86);
            pushItem({
              kind: 'image',
              title: 'Изображение из буфера ОС',
              imageUrl: r.dataUrl,
              imageKind: 'screenshot',
              width: r.width,
              height: r.height,
              sizeLabel: `${r.width} × ${r.height} · ${formatBytes(r.bytes)}`,
              app: 'clipboard',
              sourceTitle: 'Системный буфер обмена ПК',
            });
            addedAny = true;
          } else if (ci.types.includes('text/plain')) {
            const blob = await ci.getType('text/plain');
            const text = await blob.text();
            if (text.trim()) {
              handleExternalText(text, 'clipboard');
              addedAny = true;
            }
          }
        }
        if (addedAny) {
          openSidebar();
          sounds.copy();
          pushToast({ title: 'Прочитано из буфера обмена', message: 'Данные добавлены в панель.', tone: 'success' });
          return;
        }
      }
      if (navigator.clipboard?.readText) {
        const txt = await navigator.clipboard.readText();
        if (txt && txt.trim()) {
          handleExternalText(txt, 'clipboard');
          openSidebar();
          pushToast({ title: 'Текст вставлен из буфера ПК', message: shortPreviewText(txt, 70), tone: 'success' });
          return;
        }
      }
    } catch {
      // permission denied or document not focused
    }
    pushToast({
      title: 'Нажмите Ctrl+V на рабочем столе',
      message:
        'Браузер не даёт читать буфер без разрешения. Скопируйте что-нибудь и нажмите Ctrl+V здесь — тогда данные попадут в панель.',
      tone: 'info',
      duration: 6000,
    });
  }, [handleExternalText, openSidebar, pushItem, pushToast]);

  // ---------------- Global events (stable refs) ----------------
  const actionsRef = useRef({
    toggleSidebar,
    startSnipping,
    handleCopyTextAndSave,
    handleExternalText,
    readRealClipboard,
    simulateCopyNow,
  });
  actionsRef.current = {
    toggleSidebar,
    startSnipping,
    handleCopyTextAndSave,
    handleExternalText,
    readRealClipboard,
    simulateCopyNow,
  };
  const uiCloseRef = useRef<() => void>(() => {});
  uiCloseRef.current = () => {
    if (clearDialogOpen) {
      setClearDialogOpen(false);
      return;
    }
    if (previewId) {
      setPreviewId(null);
      return;
    }
    if (settingsOpen) {
      setSettingsOpen(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !snippingRef.current) {
        uiCloseRef.current();
      }
      if (!isTauriRuntime() && e.altKey && e.code === 'KeyV') {
        e.preventDefault();
        actionsRef.current.toggleSidebar();
        return;
      }
      if (!isTauriRuntime() && e.ctrlKey && e.altKey && e.code === 'KeyV') {
        e.preventDefault();
        actionsRef.current.toggleSidebar();
        return;
      }
      if (e.key === 'PrintScreen' || (e.ctrlKey && e.shiftKey && e.code === 'KeyS')) {
        e.preventDefault();
        if (!snippingRef.current) void actionsRef.current.startSnipping();
        return;
      }
      if (e.ctrlKey && !e.shiftKey && e.code === 'KeyK') {
        e.preventDefault();
        setSidebarOpen(true);
        setFocusSearchSignal((n) => n + 1);
      }
    };

    const onPaste = (e: ClipboardEvent) => {
      if (!settingsRef.current.pasteCapture) return;
      const target = e.target as HTMLElement | null;
      const inField = !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      const dt = e.clipboardData;
      if (!dt) return;

      let gotImage = false;
      for (let i = 0; i < dt.items.length; i++) {
        const item = dt.items[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            gotImage = true;
            blobToResizedDataUrl(file, 1400, 'image/jpeg', 0.86).then((r) => {
              pushItem({
                kind: 'image',
                title: 'Реальный скриншот с вашего ПК',
                imageUrl: r.dataUrl,
                imageKind: 'screenshot',
                width: r.width,
                height: r.height,
                sizeLabel: `${r.width} × ${r.height} · ${formatBytes(r.bytes)}`,
                app: 'clipboard',
                sourceTitle: 'Вставлено с вашего компьютера (Ctrl+V)',
              });
              openSidebar();
              sounds.copy();
              pushToast({
                title: 'Реальный скриншот добавлен',
                message: 'Картинка из вашего буфера обмена теперь в панели «Стекло».',
                tone: 'success',
                duration: 4200,
              });
            });
          }
        }
      }
      if (gotImage) {
        e.preventDefault();
        return;
      }
      if (!inField) {
        const text = dt.getData('text/plain');
        if (text && text.trim()) {
          e.preventDefault();
          if (itemsRef.current[0]?.text?.trim() !== text.trim()) {
            actionsRef.current.handleExternalText(text, 'clipboard');
            openSidebar();
          }
        }
      }
    };

    const onCopy = (e: ClipboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) return;
      const sel = window.getSelection()?.toString() || '';
      if (!sel.trim()) return;
      const el = (target instanceof Element ? target.closest('[data-clip-app]') : null) as HTMLElement | null;
      const app = (el?.getAttribute('data-clip-app') || 'clipboard') as SourceId;
      const validApp = APP_META[app] ? app : ('clipboard' as SourceId);
      actionsRef.current.handleExternalText(sel, validApp, 'Скопировано выделением');
    };

    // Native bridge events dispatched by the Tauri desktop shell (desktop/src-tauri)
    const onNativeToggle = () => {
      actionsRef.current.toggleSidebar();
    };
    const onNativeOpen = () => {
      openSidebar();
    };
    const onNativeShortcut = (ev: Event) => {
      const active = (ev as CustomEvent<{ active?: string }>).detail?.active;
      if (active) setActiveShortcut(active);
    };
    const onNativeClip = (ev: Event) => {
      const detail = (ev as CustomEvent<{
        kind?: 'text' | 'image';
        text?: string;
        dataUrl?: string;
        width?: number;
        height?: number;
        bytes?: number;
        sourceTitle?: string;
      }>).detail;
      if (!detail) return;
      if (detail.kind === 'image' && detail.dataUrl) {
        if (isOwnCopy(detail.dataUrl)) return;
        const latestImg = itemsRef.current.find((i) => !i.pinned && i.kind === 'image');
        if (latestImg?.imageUrl === detail.dataUrl) return;
        const w = detail.width || 0;
        const h = detail.height || 0;
        pushItem({
          kind: 'image',
          title: w && h ? `Скриншот из буфера ${w} × ${h}` : 'Изображение из буфера Windows',
          imageUrl: detail.dataUrl,
          imageKind: 'screenshot',
          width: w || undefined,
          height: h || undefined,
          sizeLabel:
            w && h && detail.bytes
              ? `${w} × ${h} · ${formatBytes(detail.bytes)}`
              : detail.bytes
                ? formatBytes(detail.bytes)
                : undefined,
          app: 'clipboard',
          sourceTitle: detail.sourceTitle || 'Системный буфер Windows (фон)',
        });
        sounds.incoming();
      } else if (detail.text && detail.text.trim()) {
        const trimmed = detail.text.trim();
        if (isOwnCopy(trimmed)) return;
        const latestText = itemsRef.current.find((i) => !i.pinned && i.text);
        if (latestText?.text?.trim() === trimmed) return;
        const cls = classifyText(trimmed);
        const hexMatch = trimmed.match(/^#([0-9a-fA-F]{6})$/);
        const looksSensitive =
          settingsRef.current.ignoreSensitiveApps &&
          /(?:пароль|password|secret|api[_-]?key)\s*[:=]/i.test(trimmed);
        pushItem({
          kind: cls.kind,
          text: trimmed,
          url: cls.url,
          domain: cls.domain,
          codeLang: cls.codeLang,
          colorHex: hexMatch ? trimmed.toLowerCase() : undefined,
          sensitive: looksSensitive || undefined,
          app: 'clipboard',
          sourceTitle: detail.sourceTitle || 'Системный буфер Windows (фон)',
        });
        sounds.incoming();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    window.addEventListener('copy', onCopy);
    window.addEventListener('steklo:toggle-sidebar', onNativeToggle);
    window.addEventListener('steklo:open-sidebar', onNativeOpen);
    window.addEventListener('steklo:shortcut', onNativeShortcut);
    window.addEventListener('steklo:native-clip', onNativeClip);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('copy', onCopy);
      window.removeEventListener('steklo:toggle-sidebar', onNativeToggle);
      window.removeEventListener('steklo:open-sidebar', onNativeOpen);
      window.removeEventListener('steklo:shortcut', onNativeShortcut);
      window.removeEventListener('steklo:native-clip', onNativeClip);
    };
  }, [pushItem, openSidebar, pushToast, isOwnCopy]);

  const openSettings = (tab: 'look' | 'behavior' | 'privacy' | 'keys' = 'look') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
    sounds.click();
  };

  // ---------------- Export / reset ----------------
  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const handleExportJSON = () => {
    downloadFile(JSON.stringify(itemsRef.current, null, 2), 'steklo-history.json', 'application/json');
    pushToast({
      title: 'Экспортировано в JSON',
      message: `Файл steklo-history.json (${itemsRef.current.length} записей) скачан.`,
      tone: 'success',
    });
  };

  const handleExportTXT = () => {
    const text = itemsRef.current
      .map((i) => {
        const t = new Date(i.createdAt).toLocaleString('ru-RU');
        const body = i.kind === 'image' ? `[Изображение: ${i.title}]` : copyableText(i);
        return `[${t}] ${APP_META[i.app]?.name}${i.pinned ? ' (закреплено)' : ''}\n${body}\n`;
      })
      .join('\n----------------------------------------\n');
    downloadFile(`Стекло — история буфера обмена\n\n${text}`, 'steklo-history.txt', 'text/plain;charset=utf-8');
    pushToast({ title: 'Экспортировано в TXT', message: 'Текстовый файл сохранён в папку Загрузки.', tone: 'success' });
  };

  const handleResetDemo = () => {
    const fresh = buildInitialItems(Date.now());
    setItems(fresh);
    setRemovingIds(new Set());
    setPreviewId(null);
    setSettingsOpen(false);
    openSidebar();
    pushToast({
      title: 'Демо-данные загружены',
      message: 'Панель «Стекло» снова заполнена примерами истории, закреплений и снимков.',
      tone: 'success',
    });
  };

  const previewItem = useMemo(() => (previewId ? items.find((i) => i.id === previewId) || null : null), [items, previewId]);

  const startWidthResize = (e: React.MouseEvent) => {
    e.preventDefault();
    void invokeNative('plugin:window|start_resize_dragging', {
      label: 'main',
      value: settings.dockSide === 'left' ? 'East' : 'West',
    })?.catch(() => {});
  };

  const accentPreset = ACCENT_PRESETS.find((p) => p.hex.toLowerCase() === settings.accent.toLowerCase());
  const accentRgb = accentPreset ? accentPreset.rgb : hexToRgbString(settings.accent);

  return (
    <div
      style={
        {
          '--accent': settings.accent,
          '--accent-rgb': accentRgb,
          '--glass-blur': `${settings.blurStrength}px`,
          '--glass-opacity': settings.glassOpacity,
        } as React.CSSProperties
      }
      className="fixed inset-0 overflow-hidden select-none text-white"
    >
      {/* ==================== NEUTRAL WEB PREVIEW / TRANSPARENT NATIVE SHELL ==================== */}
      {!isTauriRuntime() && (
        <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_18%_12%,#162b49_0,#0b172a_38%,#050914_100%)]" />
      )}

      {isTauriRuntime() && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Изменить ширину панели"
          title="Потяните, чтобы изменить ширину"
          onMouseDown={startWidthResize}
          className={`fixed top-0 bottom-0 w-2 z-[95] cursor-ew-resize hover:bg-white/10 active:bg-white/15 transition-colors ${
            settings.dockSide === 'left' ? 'right-0' : 'left-0'
          }`}
        />
      )}

        {/* Glass clipboard sidebar */}
        <Sidebar
          settings={settings}
          open={sidebarOpen}
          booting={booting}
          items={items}
          removingIds={removingIds}
          freshIds={freshIds}
          initialIds={initialIdsRef.current}
          nowTick={nowTick}
          onToggleWatch={() => updateSettings({ watchClipboard: !settings.watchClipboard })}
          onClose={() => {
            if (isTauriRuntime()) {
              void invokeNative('plugin:window|hide', { label: 'main' })?.catch(() => setSidebarOpen(false));
            } else {
              setSidebarOpen(false);
            }
          }}
          hotkeyLabel={activeShortcut}
          onCopy={handleCopyItem}
          onTogglePin={handleTogglePin}
          onDelete={handleDelete}
          onPreview={(id) => {
            setPreviewId(id);
            sounds.click();
          }}
          onRequestClear={() => setClearDialogOpen(true)}
          onOpenSettings={() => openSettings('look')}
          onSnip={() => void startSnipping()}
          onReadClipboard={readRealClipboard}
          onSimulateCopy={simulateCopyNow}
          onResetDemo={handleResetDemo}
          focusSearchSignal={focusSearchSignal}
        />

        {previewItem && (
          <PreviewWindow
            item={previewItem}
            onClose={() => setPreviewId(null)}
            onCopy={handleCopyItem}
            onTogglePin={handleTogglePin}
            onDelete={handleDelete}
            onCopyText={(t, title) => handleCopyTextAndSave(t, title, 'maps')}
            onNotify={(title, message) => pushToast({ title, message, duration: 3600 })}
            imageEditor={settings.imageEditor}
          />
        )}

        {settingsOpen && (
          <SettingsWindow
            settings={settings}
            onChange={updateSettings}
            onResetDemo={handleResetDemo}
            onExportJSON={handleExportJSON}
            onExportTXT={handleExportTXT}
            onRequestClear={() => setClearDialogOpen(true)}
            onClose={() => setSettingsOpen(false)}
            itemCount={items.length}
            pinnedCount={items.filter((i) => i.pinned).length}
            activeShortcut={activeShortcut}
            initialTab={settingsTab}
          />
        )}

      {/* ==================== CLEAR CONFIRMATION ==================== */}
      {clearDialogOpen && (
        <div className="fixed inset-0 z-[86] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-window rounded-3xl w-[420px] max-w-[94vw] p-5 animate-fade-scale">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/18 border border-rose-400/30 flex items-center justify-center text-rose-300 shrink-0">
                <Trash2 size={22} />
              </div>
              <div>
                <h2 className="text-[16px] font-semibold text-white">Очистить историю буфера?</h2>
                <p className="text-[12px] text-slate-400 mt-0.5">Карточки мягко исчезнут, а удаление можно отменить.</p>
              </div>
            </div>
            <p className="mt-4 text-[12.5px] text-slate-200/90 leading-relaxed">
              {settings.clearIncludesPinned
                ? `Будут удалены все ${items.length} элементов, включая закреплённые.`
                : `Будут удалены ${items.filter((i) => !i.pinned).length} обычных элементов. Закреплённые (${items.filter((i) => i.pinned).length}) останутся на месте.`}
            </p>
            <label className="mt-4 flex items-center gap-2.5 cursor-pointer select-none bg-white/5 rounded-xl px-3 py-2.5 border border-white/10">
              <input
                type="checkbox"
                checked={settings.clearIncludesPinned}
                onChange={(e) => updateSettings({ clearIncludesPinned: e.target.checked })}
                className="w-4 h-4 accent-sky-400 rounded"
              />
              <span className="text-[12px] text-slate-100">Удалить вместе с закреплёнными</span>
            </label>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={() => setClearDialogOpen(false)}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/16 text-[12.5px] font-medium text-slate-100 transition"
              >
                Отмена
              </button>
              <button
                onClick={handleClearAll}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-[12.5px] font-semibold text-white shadow-lg shadow-rose-950/50 transition"
              >
                Очистить ({settings.clearIncludesPinned ? items.length : items.filter((i) => !i.pinned).length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SNIPPING (frozen real frame) ==================== */}
      {snippingOpen && snipFrame && (
        <SnippingOverlay frame={snipFrame} onCancel={handleSnipCancel} onCapture={handleSnipCapture} />
      )}

      {flash && <div className="fixed inset-0 bg-white z-[98] pointer-events-none flash-overlay no-snip" />}

      {copyFlash && (
        <div className="no-snip fixed bottom-20 left-4 z-[90] pointer-events-none glass-flyout rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-[12px] text-emerald-200 shadow-2xl animate-fade-scale">
          <span className="w-5 h-5 rounded-full bg-emerald-400/25 flex items-center justify-center">
            <Check size={12} className="text-emerald-300" />
          </span>
          <span>{copyFlash}</span>
        </div>
      )}

      {/* ==================== TOASTS ==================== */}
      <div className="fixed bottom-20 left-4 z-[89] flex flex-col gap-2 w-[348px] max-w-[calc(100vw-32px)] pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="no-snip pointer-events-auto glass-flyout rounded-2xl overflow-hidden shadow-2xl animate-pop-up"
          >
            <div className="p-3.5 flex items-start gap-3">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  t.tone === 'amber'
                    ? 'bg-amber-400/20 text-amber-300'
                    : t.tone === 'success'
                      ? 'bg-emerald-400/20 text-emerald-300'
                      : 'bg-sky-400/20 text-sky-300'
                }`}
              >
                {t.tone === 'amber' ? <Trash2 size={16} /> : t.tone === 'success' ? <CheckCircle2 size={17} /> : <Info size={17} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[12.5px] font-semibold text-white leading-snug">{t.title}</div>
                {t.message && <div className="text-[11.5px] text-slate-300/85 mt-0.5 leading-relaxed break-words">{t.message}</div>}
                {t.actionLabel && t.onAction && (
                  <button
                    onClick={() => {
                      t.onAction?.();
                      dismissToast(t.id);
                    }}
                    className="mt-2 px-3 py-1.5 rounded-lg bg-sky-400/22 hover:bg-sky-400/35 text-sky-100 text-[11.5px] font-semibold transition border border-sky-300/30"
                  >
                    {t.actionLabel}
                  </button>
                )}
              </div>
              <button onClick={() => dismissToast(t.id)} className="text-slate-400 hover:text-white p-0.5 rounded" title="Закрыть">
                <X size={14} />
              </button>
            </div>
            {(t.duration ?? 4200) >= 6000 && (
              <div className="h-[3px] bg-white/5">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-amber-400 toast-bar"
                  style={{ animationDuration: `${(t.duration || 7000) / 1000}s` }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
