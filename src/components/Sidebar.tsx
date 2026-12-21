import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Pin,
  ChevronDown,
  ChevronRight,
  Trash2,
  Zap,
  Pause,
  Play,
  X,
  SlidersHorizontal,
  Camera,
  Clipboard,
  RotateCcw,
  HelpCircle,
} from 'lucide-react';
import type { ClipItem, ClipKind, Settings } from '../types';
import { GlassLogo } from './AppIcon';
import { ClipCard } from './ClipCard';

type FilterKey = 'all' | ClipKind;

interface Props {
  settings: Settings;
  open: boolean;
  booting: boolean;
  items: ClipItem[];
  removingIds: Set<string>;
  freshIds: Set<string>;
  initialIds: Set<string>;
  nowTick: number;
  onToggleWatch: () => void;
  onClose: () => void;
  onCopy: (item: ClipItem) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onPreview: (id: string) => void;
  onRequestClear: () => void;
  onOpenSettings: () => void;
  onSnip: () => void;
  onReadClipboard: () => void;
  onSimulateCopy: () => void;
  onResetDemo: () => void;
  focusSearchSignal: number;
  hotkeyLabel: string;
}

export const Sidebar: React.FC<Props> = (props) => {
  const { settings, open, items, compact } = { settings: props.settings, open: props.open, items: props.items, compact: props.settings.compactMode };
  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');
  const [pinnedOpen, setPinnedOpen] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (props.focusSearchSignal > 0) {
      const t = setTimeout(() => {
        searchRef.current?.focus();
        searchRef.current?.select();
      }, 80);
      return () => clearTimeout(t);
    }
  }, [props.focusSearchSignal]);

  const matchesQuery = (it: ClipItem) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const hay = [
      it.text || '',
      it.title || '',
      it.domain || '',
      it.codeLang || '',
      it.sourceTitle || '',
      (it.tags || []).join(' '),
      (it.files || []).map((f) => f.name).join(' '),
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  };

  const matchesKind = (it: ClipItem) => filter === 'all' || it.kind === filter;

  const counts = useMemo(() => {
    const c: Record<FilterKey, number> = { all: items.length, text: 0, code: 0, link: 0, image: 0, file: 0 };
    items.forEach((it) => {
      c[it.kind] = (c[it.kind] || 0) + 1;
    });
    return c;
  }, [items]);

  const filteredAll = useMemo(() => items.filter(matchesQuery).filter(matchesKind), [items, query, filter]);
  const pinnedList = useMemo(
    () => filteredAll.filter((i) => i.pinned).sort((a, b) => b.createdAt - a.createdAt),
    [filteredAll]
  );
  const unpinnedList = useMemo(
    () => filteredAll.filter((i) => !i.pinned).sort((a, b) => b.createdAt - a.createdAt),
    [filteredAll]
  );

  // Gently bring newest flying-in cards into view when timeline head changes
  const topUnpinnedId = unpinnedList[0]?.id;
  const prevTopRef = useRef(topUnpinnedId);
  useEffect(() => {
    if (topUnpinnedId && prevTopRef.current && prevTopRef.current !== topUnpinnedId) {
      const targetY = timelineRef.current ? timelineRef.current.offsetTop - 6 : 0;
      feedRef.current?.scrollTo({ top: targetY, behavior: 'smooth' });
    }
    prevTopRef.current = topUnpinnedId;
  }, [topUnpinnedId]);

  const tabs: { id: FilterKey; label: string; tip?: string }[] = [
    { id: 'all', label: 'Все' },
    { id: 'text', label: 'Текст' },
    { id: 'code', label: 'Код' },
    { id: 'link', label: 'Ссылки' },
    { id: 'image', label: 'Фото' },
    { id: 'file', label: 'Файлы' },
  ];

  const dockRight = settings.dockSide === 'right';
  const hiddenTransform = dockRight ? 'translate-x-[calc(100%+28px)]' : '-translate-x-[calc(100%+28px)]';

  const beginDrag = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, input, textarea, a, kbd')) return;
    const internals = (window as Window & {
      __TAURI_INTERNALS__?: { invoke?: (cmd: string, args?: Record<string, unknown>) => Promise<unknown> };
    }).__TAURI_INTERNALS__;
    void internals?.invoke?.('plugin:window|start_dragging', { label: 'main' })?.catch(() => {});
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!asideRef.current) return;
    const r = asideRef.current.getBoundingClientRect();
    asideRef.current.style.setProperty('--mx', `${e.clientX - r.left}px`);
    asideRef.current.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  const renderCards = (list: ClipItem[], offset = 0) =>
    list.map((item, idx) => {
      const isInitial = props.initialIds.has(item.id);
      const delay = isInitial ? Math.min(0.6, (idx + offset) * 0.042 + 0.08) : 0;
      return (
        <ClipCard
          key={item.id}
          item={item}
          compact={compact}
          isRemoving={props.removingIds.has(item.id)}
          isFresh={props.freshIds.has(item.id)}
          delay={delay}
          nowTick={props.nowTick}
          onCopy={props.onCopy}
          onTogglePin={props.onTogglePin}
          onDelete={props.onDelete}
          onPreview={(it) => props.onPreview(it.id)}
        />
      );
    });

  return (
    <aside
      ref={asideRef}
      data-sidebar-panel="true"
      onMouseMove={handleMouseMove}
      style={{ left: dockRight ? undefined : 10, right: dockRight ? 10 : undefined }}
      className={`fixed top-2.5 bottom-2.5 z-[45] w-[420px] max-w-[calc(100vw-20px)] rounded-[24px] glass-panel flex flex-col overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.2,0.85,0.25,1)] ${
        props.booting ? 'animate-sidebar-in' : ''
      } ${open ? 'opacity-100 translate-x-0' : `opacity-0 ${hiddenTransform} pointer-events-none`}`}
    >
      {/* Ambient internal glows for glass depth */}
      <div
        className="pointer-events-none absolute -top-24 -left-20 w-64 h-64 rounded-full blur-3xl opacity-25"
        style={{ background: 'radial-gradient(circle, #38bdf8 0%, transparent 70%)' }}
      />
      <div className="pointer-events-none absolute -bottom-24 right-0 w-64 h-64 rounded-full blur-3xl opacity-20 bg-amber-500" />
      {/* Specular light following pointer */}
      <div
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          background:
            'radial-gradient(380px circle at var(--mx, 50%) var(--my, 0px), rgba(160, 215, 255, 0.11), transparent 65%)',
        }}
      />

      {props.booting && <div className="shimmer-sweep" />}

      {/* HEADER */}
      <div className="px-3.5 pt-3 pb-2.5 shrink-0 relative z-10">
        <div className="flex items-center justify-between gap-2" onMouseDown={beginDrag}>
          <div className="flex items-center gap-2.5 min-w-0 cursor-move">
            <div className="relative shrink-0">
              <GlassLogo size={36} className="drop-shadow-[0_4px_14px_rgba(56,189,248,0.35)]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-[16px] font-semibold tracking-tight text-white leading-none">Буфер обмена</h1>
                <span className="px-1.5 py-0.5 rounded-md text-[9.5px] font-semibold tracking-wider uppercase bg-sky-400/15 text-sky-200 border border-sky-300/20">
                  BuferObmena
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    settings.watchClipboard ? 'bg-emerald-400 live-dot' : 'bg-slate-400'
                  }`}
                />
                <span className="text-[11px] text-slate-300/75 truncate">
                  {settings.watchClipboard ? 'Следит за буфером' : 'Перехват выключен'} ·{' '}
                  <b className="text-slate-100 font-semibold">{items.length}</b>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              onClick={props.onToggleWatch}
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition ${
                settings.watchClipboard
                  ? 'text-emerald-300 hover:bg-white/10'
                  : 'text-amber-300 bg-amber-400/12 hover:bg-amber-400/20'
              }`}
              title={settings.watchClipboard ? 'Приостановить перехват буфера' : 'Включить перехват буфера'}
            >
              {settings.watchClipboard ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <button
              onClick={props.onOpenSettings}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-200/85 hover:text-white hover:bg-white/12 transition"
              title="Параметры панели"
            >
              <SlidersHorizontal size={15} />
            </button>
            <button
              onClick={props.onClose}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-200/85 hover:text-white hover:bg-white/12 transition"
              title={`Скрыть панель (${props.hotkeyLabel})`}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="mt-2.5 flex items-center gap-2 px-3 py-[7px] rounded-xl bg-[#07111f]/50 border border-white/12 focus-within:border-sky-400/55 focus-within:shadow-[0_0_0_3px_rgba(56,189,248,0.12)] transition backdrop-blur-md">
          <Search size={15} className="text-sky-300/85 shrink-0" />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по истории, кодам и приложениям..."
            className="flex-1 min-w-0 bg-transparent text-[12.5px] text-white placeholder:text-slate-400/85 outline-none select-text"
          />
          {query ? (
            <button
              onClick={() => {
                setQuery('');
                searchRef.current?.focus();
              }}
              className="text-slate-400 hover:text-white"
              title="Очистить поиск"
            >
              <X size={13} />
            </button>
          ) : (
            <kbd className="hidden sm:inline px-1.5 py-0.5 rounded bg-white/8 border border-white/10 text-[9.5px] text-slate-300 font-code">
              Ctrl K
            </kbd>
          )}
        </div>

        {/* Filter tabs */}
        <div className="mt-2 flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
          {tabs.map((t) => {
            const active = filter === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setFilter(t.id)}
                className={`shrink-0 flex items-center px-2 py-1.5 rounded-lg text-[11px] font-medium transition border ${
                  active
                    ? 'bg-[var(--accent)] text-slate-950 border-transparent shadow-[0_4px_16px_-4px_rgba(var(--accent-rgb),0.7)]'
                    : 'bg-white/[0.08] text-slate-100/90 hover:bg-white/14 border-white/10'
                }`}
              >
                <span>{t.label}</span>
                <span className={`ml-1 text-[9.5px] ${active ? 'text-slate-900 font-semibold' : 'text-slate-300/75'}`}>
                  {counts[t.id] || 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Action row */}
        <div className="mt-2 flex items-center gap-1.5">
          <button
            onClick={props.onSnip}
            className="flex-1 flex items-center justify-center gap-1.5 h-8 rounded-xl bg-sky-400/18 hover:bg-sky-400/30 border border-sky-300/28 text-sky-50 text-[11.5px] font-medium transition"
            title="Открыть «Ножницы» и снять область экрана (PrtSc)"
          >
            <Camera size={13} /> Снимок экрана
          </button>
          <button
            onClick={props.onReadClipboard}
            className="flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/14 text-slate-100 text-[11.5px] font-medium transition"
            title="Вставить реальный текст или скриншот из буфера вашего ПК (или нажмите Ctrl+V на фоне рабочего стола)"
          >
            <Clipboard size={12} /> Вставить
          </button>
          <button
            onClick={props.onSimulateCopy}
            className="flex items-center justify-center gap-1 h-8 px-2 rounded-xl bg-amber-400/18 hover:bg-amber-400/30 border border-amber-300/28 text-amber-50 text-[11.5px] font-medium transition"
            title="Мгновенно прислать новое «копирование» в панель"
          >
            <Zap size={13} className="text-amber-300" /> Тест
          </button>
          <button
            onClick={props.onRequestClear}
            disabled={items.length === 0}
            className="w-8 h-8 rounded-xl flex items-center justify-center bg-white/8 hover:bg-rose-500/25 text-slate-200 hover:text-rose-200 border border-white/12 hover:border-rose-400/30 transition disabled:opacity-35"
            title="Очистить историю буфера"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* FEED */}
      <div ref={feedRef} className={`flex-1 overflow-y-auto glass-scroll px-3 pb-3 space-y-2.5 relative z-10 ${compact ? 'space-y-2' : ''}`}>
        {pinnedList.length > 0 && (
          <div>
            <button
              onClick={() => setPinnedOpen((p) => !p)}
              className="w-full flex items-center justify-between px-1.5 py-1.5 rounded-lg hover:bg-white/5 transition"
            >
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300/95">
                <Pin size={12} fill="currentColor" /> Закреплённые
                <span className="px-1.5 py-0.2 rounded-full bg-amber-400/18 text-amber-200 text-[10px]">{pinnedList.length}</span>
              </span>
              <ChevronDown size={14} className={`text-amber-200/60 transition-transform ${pinnedOpen ? '' : '-rotate-90'}`} />
            </button>
            {pinnedOpen && <div className="space-y-2.5 mt-1">{renderCards(pinnedList, 0)}</div>}
          </div>
        )}

        {unpinnedList.length > 0 && (
          <div ref={timelineRef}>
            <div className="flex items-center justify-between px-1.5 py-1.5 text-[10.5px] text-slate-400/85 font-medium">
              <span>{query || filter !== 'all' ? 'Результаты' : 'Сегодня · история'}</span>
              {(query || filter !== 'all') && (
                <button
                  onClick={() => {
                    setQuery('');
                    setFilter('all');
                  }}
                  className="text-sky-300 hover:text-sky-200 text-[10.5px]"
                >
                  Сбросить
                </button>
              )}
            </div>
            <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
              {renderCards(unpinnedList, pinnedOpen ? pinnedList.length : 0)}
            </div>
          </div>
        )}

        {filteredAll.length === 0 && (
          <div className="mt-6 rounded-2xl glass-card p-5 text-center">
            <div className="mx-auto w-16 h-16 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center mb-3">
              {items.length === 0 ? <GlassLogo size={44} /> : <Search size={26} className="text-slate-300/70" />}
            </div>
            <div className="text-[14px] font-semibold text-white">
              {items.length === 0 ? 'Буфер пуст — чистый лист' : 'Ничего не нашлось'}
            </div>
            <p className="mt-1.5 text-[12px] text-slate-300/75 leading-relaxed">
              {items.length === 0
                ? 'Скопируйте любой текст в приложении Windows, нажмите Ctrl+V в окне «Буфер обмена» или сделайте снимок экрана — настоящий элемент появится здесь.'
                : `По запросу «${query}» ничего нет. Попробуйте изменить запрос или сбросить фильтр.`}
            </p>
            <div className="mt-4 flex flex-col gap-2">
              {items.length === 0 ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={props.onSnip}
                      className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-sky-400/20 hover:bg-sky-400/30 text-sky-100 text-[12px] font-medium transition"
                    >
                      <Camera size={14} /> Скриншот
                    </button>
                    <button
                      onClick={props.onSimulateCopy}
                      className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 text-amber-100 text-[12px] font-medium transition"
                    >
                      <Zap size={14} /> Тест потока
                    </button>
                  </div>
                  <button
                    onClick={props.onResetDemo}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/8 hover:bg-white/14 text-slate-100 text-[12px] font-medium transition"
                  >
                    <RotateCcw size={13} /> Вернуть демо-историю
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    setQuery('');
                    setFilter('all');
                  }}
                  className="py-2 rounded-xl bg-white/10 hover:bg-white/16 text-white text-[12px] font-medium transition"
                >
                  Сбросить поиск и фильтры
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* FOOTER */}
      <div className="relative px-3.5 py-2.5 border-t border-white/10 bg-[#08111f]/35 backdrop-blur-md flex items-center justify-between text-[10.5px] text-slate-400 shrink-0 z-20">
        <div className="flex items-center gap-2">
          <div className="w-14 h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-amber-400 transition-all duration-500"
              style={{ width: `${Math.min(100, (items.length / settings.maxHistory) * 100)}%` }}
            />
          </div>
          <span>
            {items.length} из {settings.maxHistory}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline text-slate-400/80">{props.hotkeyLabel} — скрыть</span>
          <button
            onClick={() => setShowHelp((s) => !s)}
            className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/12 transition"
            title="Как пользоваться панелью"
          >
            <HelpCircle size={14} />
          </button>
        </div>
      </div>

      {/* Mini help flyout */}
      {showHelp && (
        <div className="absolute right-3 bottom-14 w-[300px] glass-flyout rounded-2xl p-3.5 z-30 animate-fade-scale text-[11.5px] text-slate-200 shadow-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-white text-[12.5px]">Как пользоваться буфером обмена</span>
            <button onClick={() => setShowHelp(false)} className="text-slate-400 hover:text-white">
              <X size={14} />
            </button>
          </div>
          <ul className="space-y-2 text-slate-300 leading-relaxed">
            <li className="flex gap-2">
              <ChevronRight size={13} className="text-sky-300 shrink-0 mt-0.5" />
              <span>Нажмите <b className="text-white">Ctrl+V</b>, когда окно «Буфер обмена» в фокусе, чтобы добавить <b className="text-white">реальный текст или изображение</b> из буфера вашего ПК.</span>
            </li>
            <li className="flex gap-2">
              <ChevronRight size={13} className="text-sky-300 shrink-0 mt-0.5" />
              <span>Нажмите <b className="text-white">PrtSc</b> или кнопку «Снимок экрана» — «Ножницы» снимут выбранную область.</span>
            </li>
            <li className="flex gap-2">
              <ChevronRight size={13} className="text-sky-300 shrink-0 mt-0.5" />
              <span>Нативное окно Tauri: хоткей <b className="text-white">{props.hotkeyLabel}</b> показывает и скрывает панель поверх реальных окон Windows.</span>
            </li>
          </ul>
        </div>
      )}
    </aside>
  );
};
