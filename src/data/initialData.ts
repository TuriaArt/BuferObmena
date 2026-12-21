import type { ClipItem, Settings } from '../types';
import { getMockShot } from '../utils/screenshots';
import spbBridgeUrl from '../assets/spb-bridge.jpg';

export const DEFAULT_SETTINGS: Settings = {
  glassOpacity: 0.74,
  blurStrength: 36,
  accent: '#00a6ff',
  compactMode: false,
  maxHistory: 1000,
  liveStream: false,
  liveInterval: 16,
  soundEnabled: true,
  volume: 0.55,
  pasteCapture: true,
  imageEditor: 'mspaint',
  ignoreSensitiveApps: true,
  clearIncludesPinned: false,
  dockSide: 'right',
  excludeSidebarFromSnip: false,
  alwaysOnTop: true,
  hotkey: 'Ctrl+Shift+V',
  watchClipboard: true,
};

const M = 60_000;

export function buildInitialItems(now = Date.now()): ClipItem[] {
  const codeShot = getMockShot('code');
  const chatShot = getMockShot('chat');
  const termShot = getMockShot('terminal');

  return [
    {
      id: 'pin-wifi',
      kind: 'text',
      title: 'Wi-Fi в студии',
      text: 'Сеть: Steklo_Studio_5GHz\nПароль: Severnaya_Zvezda!24',
      app: 'notepad',
      sourceTitle: 'доступы.txt — Блокнот',
      createdAt: now - 12 * M,
      pinned: true,
      sensitive: true,
    },
    {
      id: 'pin-css',
      kind: 'code',
      codeLang: 'CSS',
      text: `.glass-panel {\n  background: rgba(18, 36, 64, 0.56);\n  backdrop-filter: blur(40px) saturate(180%);\n  border: 1px solid rgba(255,255,255,0.14);\n}`,
      app: 'vscode',
      sourceTitle: 'glass.css — glass-clipboard',
      createdAt: now - 45 * M,
      pinned: true,
      sizeLabel: '5 строк',
    },
    {
      id: 'init-1',
      kind: 'text',
      text: 'Давай сделаем панель не просто тёмной, а как настоящее стекло — сквозь неё должны проступать синие сумерки и янтарные огни на мокром стекле ✨',
      app: 'telegram',
      sourceTitle: 'Telegram · Дизайн · Стекло',
      createdAt: now - 1 * M - 14_000,
      pinned: false,
      sizeLabel: '147 символов',
    },
    {
      id: 'init-2',
      kind: 'image',
      title: 'Снимок области · ClipboardCard.tsx',
      imageUrl: codeShot.dataUrl,
      imageKind: 'screenshot',
      width: codeShot.width,
      height: codeShot.height,
      app: 'snipping',
      sourceTitle: 'Ножницы — снимок экрана',
      sizeLabel: `${codeShot.width} × ${codeShot.height} · 182 КБ`,
      createdAt: now - 4 * M,
      pinned: false,
    },
    {
      id: 'init-3',
      kind: 'link',
      title: 'Прогулка от Эрмитажа до Стрелки В.О.',
      url: 'https://yandex.ru/maps/2/saint-petersburg/?ll=30.3170%2C59.9425&z=15&rtext=59.9398%2C30.3146~59.9432%2C30.3045',
      domain: 'yandex.ru/maps',
      linkStyle: 'map',
      mapMeta: { from: 'Дворцовая пл.', to: 'Стрелка В.О.', distance: '1,8 км', time: '22 мин пешком' },
      text: 'Санкт-Петербург, Дворцовая площадь → Стрелка Васильевского острова (маршрут пешком через Дворцовый мост)',
      app: 'maps',
      sourceTitle: 'Яндекс Карты — Санкт-Петербург',
      createdAt: now - 8 * M,
      pinned: false,
    },
    {
      id: 'init-4',
      kind: 'code',
      codeLang: 'TypeScript',
      text: `export function formatRelativeTime(ts: number): string {\n  const diff = Math.round((Date.now() - ts) / 1000);\n  if (diff < 45) return 'только что';\n  const m = Math.floor(diff / 60);\n  if (m < 60) return \`\${m} мин назад\`;\n  return new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });\n}`,
      app: 'vscode',
      sourceTitle: 'formatTime.ts — Visual Studio Code',
      createdAt: now - 16 * M,
      pinned: false,
    },
    {
      id: 'init-5',
      kind: 'link',
      title: 'Windows Acrylic и Mica: как устроен настоящий материал в Windows 11',
      url: 'https://learn.microsoft.com/ru-ru/windows/apps/design/style/acrylic',
      domain: 'learn.microsoft.com',
      linkStyle: 'article',
      text: 'Acrylic — это полупрозрачный материал, использующий эффекты размытия и шума. Он придаёт интерфейсу глубину и ощущение слоёв...',
      app: 'edge',
      sourceTitle: 'Документация Microsoft — Microsoft Edge',
      sizeLabel: 'Microsoft Learn · Дизайн WinUI',
      createdAt: now - 26 * M,
      pinned: false,
    },
    {
      id: 'init-6',
      kind: 'file',
      title: '3 файла · C:\\Users\\Alex\\Desktop\\Релиз 2.4',
      text: 'C:\\Users\\Alex\\Desktop\\Релиз 2.4\\Макет_Стекла_v4.fig\nC:\\Users\\Alex\\Desktop\\Релиз 2.4\\Презентация_для_команды.pptx\nC:\\Users\\Alex\\Desktop\\Релиз 2.4\\Fluent_иконки.zip',
      files: [
        { name: 'Макет_Стекла_v4.fig', size: '24,8 МБ', ext: 'FIG' },
        { name: 'Презентация_для_команды.pptx', size: '18,3 МБ', ext: 'PPT' },
        { name: 'Fluent_иконки.zip', size: '14,1 МБ', ext: 'ZIP' },
      ],
      app: 'explorer',
      sourceTitle: 'Проводник · Рабочий стол\\Релиз 2.4',
      createdAt: now - 39 * M,
      pinned: false,
    },
    {
      id: 'init-7',
      kind: 'image',
      title: 'Дворцовый мост в синий час.jpg',
      imageUrl: spbBridgeUrl,
      imageKind: 'photo',
      width: 1536,
      height: 1024,
      app: 'telegram',
      sourceTitle: 'Telegram · Вечерний Петербург',
      sizeLabel: '1536 × 1024 · 318 КБ',
      createdAt: now - 54 * M,
      pinned: false,
    },
    {
      id: 'init-8',
      kind: 'code',
      codeLang: 'SQL',
      text: `-- Самые активные типы в буфере за неделю\nSELECT kind, COUNT(*) AS copies\nFROM clipboard_events\nWHERE copied_at >= now() - interval '7 days'\nGROUP BY kind\nORDER BY copies DESC;`,
      app: 'powershell',
      sourceTitle: 'psql — Терминал Windows',
      createdAt: now - 74 * M,
      pinned: false,
    },
    {
      id: 'init-9',
      kind: 'text',
      text: 'Встречаемся в 18:30 у Гостиного двора, выход из метро к каналу Грибоедова. Сначала кофе, потом прогулка к Дворцовой набережной.',
      app: 'word',
      sourceTitle: 'Планы_на_пятницу.docx — Word',
      sizeLabel: '116 символов',
      createdAt: now - 108 * M,
      pinned: false,
    },
    {
      id: 'init-10',
      kind: 'image',
      title: 'Снимок экрана · Терминал (сборка)',
      imageUrl: termShot.dataUrl,
      imageKind: 'screenshot',
      width: termShot.width,
      height: termShot.height,
      app: 'snipping',
      sourceTitle: 'Ножницы — снимок экрана',
      sizeLabel: `${termShot.width} × ${termShot.height} · 176 КБ`,
      createdAt: now - 145 * M,
      pinned: false,
    },
    {
      id: 'init-11',
      kind: 'text',
      text: '#38BDF8',
      colorHex: '#38bdf8',
      app: 'figma',
      sourceTitle: 'Figma · Tokens / Accent Cyan',
      sizeLabel: 'sRGB · 56, 189, 248',
      createdAt: now - 175 * M,
      pinned: false,
    },
    {
      id: 'init-12',
      kind: 'image',
      title: 'Скриншот чата · Telegram Desktop',
      imageUrl: chatShot.dataUrl,
      imageKind: 'screenshot',
      width: chatShot.width,
      height: chatShot.height,
      app: 'snipping',
      sourceTitle: 'Ножницы — снимок экрана',
      sizeLabel: `${chatShot.width} × ${chatShot.height} · 165 КБ`,
      createdAt: now - 230 * M,
      pinned: false,
    },
  ];
}

type DemoTemplate = Omit<ClipItem, 'id' | 'createdAt' | 'pinned'>;

let shotCache: Record<string, ReturnType<typeof getMockShot>> | null = null;
function shots() {
  if (!shotCache) {
    shotCache = {
      code: getMockShot('code'),
      chat: getMockShot('chat'),
      terminal: getMockShot('terminal'),
      design: getMockShot('design'),
    };
  }
  return shotCache;
}

export function getDemoPool(): DemoTemplate[] {
  const s = shots();
  return [
    {
      kind: 'code',
      codeLang: 'PowerShell',
      text: `Get-ChildItem "$env:USERPROFILE\\Pictures\\Screenshots" |\n  Sort-Object LastWriteTime -Descending |\n  Select-Object -First 5 Name, Length`,
      app: 'powershell',
      sourceTitle: 'Windows PowerShell — Терминал',
    },
    {
      kind: 'text',
      text: 'Скопируй адрес: Санкт-Петербург, наб. реки Фонтанки, 34 — прямо напротив Аничкова дворца, там тихий двор-колодец.',
      app: 'telegram',
      sourceTitle: 'Telegram · Прогулки выходного дня',
    },
    {
      kind: 'link',
      title: 'glass-clipboard / acrylic-sidebar — Буфер обмена для Windows',
      url: 'https://github.com/glass-clipboard/acrylic-sidebar',
      domain: 'github.com',
      linkStyle: 'repo',
      sizeLabel: '★ 4 820 · C# 61% · TypeScript 29%',
      text: 'Нативный менеджер истории буфера обмена в стиле Windows 11: скриншоты, код, закрепление и живой поиск.',
      app: 'github',
      sourceTitle: 'GitHub — glass-clipboard/acrylic-sidebar',
    },
    {
      kind: 'image',
      title: 'Экспорт кадра · Sidebar_Acrylic_v4',
      imageUrl: s.design.dataUrl,
      imageKind: 'screenshot',
      width: s.design.width,
      height: s.design.height,
      app: 'figma',
      sourceTitle: 'Figma · Стекло · Sidebar Design System',
      sizeLabel: `${s.design.width} × ${s.design.height} · 204 КБ`,
    },
    {
      kind: 'text',
      text: '#FFB86B',
      colorHex: '#ffb86b',
      app: 'figma',
      sourceTitle: 'Figma · Tokens / Amber Sunset',
      sizeLabel: 'sRGB · 255, 184, 107',
    },
    {
      kind: 'code',
      codeLang: 'Python',
      text: `import win32clipboard\n\ndef read_text() -> str:\n    win32clipboard.OpenClipboard()\n    data = win32clipboard.GetClipboardData(win32clipboard.CF_UNICODETEXT)\n    win32clipboard.CloseClipboard()\n    return data`,
      app: 'vscode',
      sourceTitle: 'clipboard_win.py — Visual Studio Code',
    },
    {
      kind: 'link',
      title: 'До Исаакиевского собора — кратчайший пеший путь',
      url: 'https://yandex.ru/maps/2/saint-petersburg/?ll=30.308%2C59.935&z=15',
      domain: 'yandex.ru/maps',
      linkStyle: 'map',
      mapMeta: { from: 'Сенная площадь', to: 'Исаакиевский собор', distance: '1,4 км', time: '18 мин пешком' },
      text: 'Маршрут пешком: Санкт-Петербург, Сенная площадь → Исаакиевский собор (через Синий мост и Мойку)',
      app: 'maps',
      sourceTitle: 'Яндекс Карты — СПб',
    },
    {
      kind: 'file',
      title: '2 файла · Загрузки',
      text: 'C:\\Users\\Alex\\Downloads\\ТЗ_GlassPanel_2026.pdf\nC:\\Users\\Alex\\Downloads\\Логотип_Стекло_256.png',
      files: [
        { name: 'ТЗ_GlassPanel_2026.pdf', size: '3,4 МБ', ext: 'PDF' },
        { name: 'Логотип_Стекло_256.png', size: '284 КБ', ext: 'PNG' },
      ],
      app: 'explorer',
      sourceTitle: 'Проводник · Загрузки',
    },
    {
      kind: 'text',
      text: 'Когда карточка удаляется, она должна растворяться в воздухе — не просто исчезать резко. И чтобы можно было вернуть всё через «Отменить».',
      app: 'word',
      sourceTitle: 'Ревью_моушена.docx — Word',
    },
    {
      kind: 'image',
      title: 'Снимок экрана · VS Code (буфер обмена)',
      imageUrl: s.code.dataUrl,
      imageKind: 'screenshot',
      width: s.code.width,
      height: s.code.height,
      app: 'snipping',
      sourceTitle: 'Ножницы — PrintScreen',
      sizeLabel: `${s.code.width} × ${s.code.height} · 182 КБ`,
    },
    {
      kind: 'code',
      codeLang: 'Bash',
      text: `# Поиск по истории копирования из терминала\nhistory | grep -i "Set-Clipboard" | tail -n 10`,
      app: 'terminal',
      sourceTitle: 'Ubuntu (WSL) — Терминал Windows',
    },
    {
      kind: 'link',
      title: 'Как работает синтез звука стекла в Web Audio API',
      url: 'https://www.youtube.com/watch?v=glass-synth-web-audio',
      domain: 'youtube.com',
      linkStyle: 'video',
      sizeLabel: 'YouTube · 12:48 · Канал «Звук интерфейсов»',
      text: 'Разбор чистых синусоидальных обертонов и реверберации для мягкого хрустального щелчка.',
      app: 'chrome',
      sourceTitle: 'YouTube — Google Chrome',
    },
    {
      kind: 'image',
      title: 'Дворцовый мост, развод в синий час',
      imageUrl: spbBridgeUrl,
      imageKind: 'photo',
      width: 1536,
      height: 1024,
      app: 'edge',
      sourceTitle: 'Microsoft Edge · Тревел-гид по СПб',
      sizeLabel: '1536 × 1024 · 318 КБ',
    },
    {
      kind: 'code',
      codeLang: 'JSON',
      text: `{\n  "material": "Mica.Alt",\n  "blur": 40,\n  "tint": "#12223A",\n  "tintOpacity": 0.56,\n  "borderAccent": true\n}`,
      app: 'vscode',
      sourceTitle: 'theme.acrylic.json — Visual Studio Code',
    },
    {
      kind: 'text',
      text: 'Презентация для команды перенесена на 16:00, ссылка на звонок: https://telemost.yandex.ru/j/5920481123',
      app: 'edge',
      sourceTitle: 'Яндекс Телемост — Microsoft Edge',
    },
    {
      kind: 'image',
      title: 'Скриншот переписки · Дизайн-команда',
      imageUrl: s.chat.dataUrl,
      imageKind: 'screenshot',
      width: s.chat.width,
      height: s.chat.height,
      app: 'snipping',
      sourceTitle: 'Ножницы — снимок окна',
      sizeLabel: `${s.chat.width} × ${s.chat.height} · 165 КБ`,
    },
    {
      kind: 'link',
      title: 'microsoft / PowerToys — официальные утилиты для Windows',
      url: 'https://github.com/microsoft/PowerToys',
      domain: 'github.com',
      linkStyle: 'repo',
      sizeLabel: '★ 118 тыс. · C#',
      text: 'FancyZones, PowerToys Run, Advanced Paste и другие инструменты для продуктивности на Windows.',
      app: 'github',
      sourceTitle: 'GitHub — microsoft/PowerToys',
    },
    {
      kind: 'code',
      codeLang: 'Rust',
      text: `#[tauri::command]\nfn copy_image_to_clipboard(bytes: Vec<u8>) -> Result<(), String> {\n    let mut cb = Clipboard::new().map_err(|e| e.to_string())?;\n    cb.set_image(...).map_err(|e| e.to_string())\n}`,
      app: 'vscode',
      sourceTitle: 'src-tauri/src/lib.rs — Rust (Windows crate)',
    },
  ];
}

export function classifyText(raw: string): Pick<ClipItem, 'kind' | 'url' | 'domain' | 'codeLang'> {
  const trimmed = raw.trim();
  if (/^https?:\/\/[^\s]+$/i.test(trimmed)) {
    try {
      const u = new URL(trimmed);
      return { kind: 'link', url: trimmed, domain: u.hostname.replace(/^www\./, '') };
    } catch {
      /* ignore */
    }
  }
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return { kind: 'text' };
  }
  if (
    /(import |from |export |const |let |function |SELECT |def |class |console\.log|<div|<span|backdrop-filter|\{\s*\})/.test(trimmed) &&
    (trimmed.includes('{') || trimmed.includes(';') || trimmed.includes('SELECT') || trimmed.includes('import '))
  ) {
    const lang = trimmed.includes('SELECT') || trimmed.includes('FROM ') ? 'SQL' : trimmed.includes('def ') ? 'Python' : 'TypeScript';
    return { kind: 'code', codeLang: lang };
  }
  return { kind: 'text' };
}
