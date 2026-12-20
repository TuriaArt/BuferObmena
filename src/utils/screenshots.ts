// Procedural realistic desktop screenshots drawn on <canvas>.
// Cached once so cards render instantly and look like genuine Win11 captures.

export interface ShotResult {
  dataUrl: string;
  width: number;
  height: number;
}

const cache = new Map<string, ShotResult>();

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawWallpaperBackdrop(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#081326');
  g.addColorStop(0.5, '#13294a');
  g.addColorStop(1, '#091326');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const blobs = [
    { x: W * 0.8, y: H * 0.28, r: 240, c: 'rgba(255, 168, 66, 0.42)' },
    { x: W * 0.92, y: H * 0.62, r: 200, c: 'rgba(255, 130, 50, 0.32)' },
    { x: W * 0.64, y: H * 0.75, r: 260, c: 'rgba(56, 189, 248, 0.3)' },
    { x: W * 0.2, y: H * 0.2, r: 280, c: 'rgba(37, 99, 235, 0.28)' },
    { x: W * 0.86, y: H * 0.86, r: 160, c: 'rgba(251, 191, 36, 0.32)' },
  ];
  ctx.save();
  ctx.filter = 'blur(36px)';
  blobs.forEach((b) => {
    ctx.fillStyle = b.c;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function windowFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  bodyBg: string,
  titleBg: string,
  r = 12
) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 22;
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = titleBg;
  ctx.fill();
  ctx.restore();

  ctx.save();
  rr(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.fillStyle = titleBg;
  ctx.fillRect(x, y, w, 38);
  ctx.fillStyle = bodyBg;
  ctx.fillRect(x, y + 38, w, h - 38);

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r);
  ctx.stroke();

  // App icon placeholder + title
  ctx.fillStyle = 'rgba(56,189,248,0.9)';
  rr(ctx, x + 14, y + 12, 15, 15, 3);
  ctx.fill();
  ctx.font = '500 13px "Segoe UI", Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 38, y + 19);

  // Windows 11 caption buttons
  const bx = x + w - 138;
  ctx.strokeStyle = 'rgba(255,255,255,0.78)';
  ctx.lineWidth = 1.2;
  // minimize
  ctx.beginPath();
  ctx.moveTo(bx + 16, y + 19);
  ctx.lineTo(bx + 26, y + 19);
  ctx.stroke();
  // maximize
  ctx.strokeRect(bx + 60, y + 13, 11, 11);
  // close
  ctx.beginPath();
  ctx.moveTo(bx + 112, y + 13);
  ctx.lineTo(bx + 123, y + 24);
  ctx.moveTo(bx + 123, y + 13);
  ctx.lineTo(bx + 112, y + 24);
  ctx.stroke();
  ctx.restore();
}

type Token = { t: string; c: string };

function drawCodeLines(
  ctx: CanvasRenderingContext2D,
  lines: Token[][],
  x: number,
  y: number,
  lineHeight: number,
  fontSize = 14,
  lineNumbers = true,
  startLine = 1
) {
  ctx.font = `${fontSize}px "JetBrains Mono", Consolas, monospace`;
  ctx.textBaseline = 'top';
  lines.forEach((tokens, i) => {
    const ly = y + i * lineHeight;
    if (lineNumbers) {
      ctx.fillStyle = 'rgba(148,163,184,0.5)';
      ctx.textAlign = 'right';
      ctx.fillText(String(startLine + i), x + 38, ly);
    }
    ctx.textAlign = 'left';
    let lx = x + (lineNumbers ? 62 : 0);
    for (const tk of tokens) {
      ctx.fillStyle = tk.c;
      ctx.fillText(tk.t, lx, ly);
      lx += ctx.measureText(tk.t).width;
    }
  });
}

export function getMockShot(kind: 'code' | 'chat' | 'terminal' | 'design'): ShotResult {
  const cached = cache.get(kind);
  if (cached) return cached;

  const W = 1440;
  const H = 900;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  drawWallpaperBackdrop(ctx, W, H);

  if (kind === 'code') {
    const x = 48;
    const y = 34;
    const w = W - 96;
    const h = H - 76;
    windowFrame(ctx, x, y, w, h, 'ClipboardCard.tsx — glass-clipboard — Visual Studio Code', '#181818', '#202020', 10);

    // Activity bar
    ctx.fillStyle = '#181818';
    ctx.fillRect(x, y + 38, 48, h - 38 - 24);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.moveTo(x + 48.5, y + 38);
    ctx.lineTo(x + 48.5, y + h - 24);
    ctx.stroke();

    // Activity icons
    for (let i = 0; i < 5; i++) {
      const ay = y + 64 + i * 52;
      if (i === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 2, ay - 10, 2.5, 30);
      }
      ctx.strokeStyle = i === 0 ? '#e5e7eb' : 'rgba(226,232,240,0.45)';
      ctx.lineWidth = 1.8;
      if (i === 0) ctx.strokeRect(x + 17, ay, 15, 19);
      if (i === 1) {
        ctx.beginPath();
        ctx.arc(x + 23, ay + 8, 7, 0, Math.PI * 2);
        ctx.moveTo(x + 28, ay + 13);
        ctx.lineTo(x + 33, ay + 19);
        ctx.stroke();
      }
      if (i === 2) {
        ctx.beginPath();
        ctx.arc(x + 18, ay + 4, 3.5, 0, Math.PI * 2);
        ctx.arc(x + 29, ay + 4, 3.5, 0, Math.PI * 2);
        ctx.arc(x + 23, ay + 16, 3.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (i === 3) {
        ctx.strokeRect(x + 16, ay, 7, 7);
        ctx.strokeRect(x + 26, ay, 7, 7);
        ctx.strokeRect(x + 16, ay + 10, 7, 7);
        ctx.strokeRect(x + 26, ay + 10, 7, 7);
      }
    }

    // Explorer
    const ex = x + 48;
    ctx.fillStyle = '#181818';
    ctx.fillRect(ex, y + 38, 236, h - 38 - 24);
    ctx.fillStyle = '#9ca3af';
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.fillText('ПРОВОДНИК', ex + 20, y + 62);
    ctx.fillStyle = '#e5e7eb';
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.fillText('▾  GLASS-CLIPBOARD', ex + 14, y + 94);

    const tree = [
      { t: '▾  src', d: 0, c: '#cbd5e1' },
      { t: '▾  components', d: 1, c: '#cbd5e1' },
      { t: 'ClipboardCard.tsx', d: 2, c: '#e2e8f0', active: true },
      { t: 'GlassPanel.tsx', d: 2, c: '#93c5fd' },
      { t: 'useClipboard.ts', d: 1, c: '#93c5fd' },
      { t: 'glass.css', d: 1, c: '#60a5fa' },
      { t: 'types.ts', d: 1, c: '#93c5fd' },
      { t: 'package.json', d: 0, c: '#4ade80' },
      { t: 'tsconfig.json', d: 0, c: '#93c5fd' },
      { t: 'README.md', d: 0, c: '#cbd5e1' },
    ];
    tree.forEach((row, i) => {
      const ty = y + 124 + i * 28;
      if (row.active) {
        ctx.fillStyle = 'rgba(255,255,255,0.09)';
        ctx.fillRect(ex, ty - 6, 236, 27);
      }
      ctx.fillStyle = row.c;
      ctx.font = `${row.active ? '500' : '400'} 13px "Segoe UI", sans-serif`;
      ctx.fillText(row.t, ex + 16 + row.d * 16, ty);
    });

    // Tabs bar
    const edx = ex + 236;
    ctx.fillStyle = '#181818';
    ctx.fillRect(edx, y + 38, w - 48 - 236, 36);
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(edx, y + 38, 210, 36);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(edx, y + 38, 210, 2);
    ctx.fillStyle = '#e5e7eb';
    ctx.font = '400 13px "Segoe UI", sans-serif';
    ctx.fillText('ClipboardCard.tsx', edx + 18, y + 61);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText('glass.css', edx + 228, y + 61);
    ctx.fillText('types.ts', edx + 325, y + 61);

    // Breadcrumb
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(edx, y + 74, w - 48 - 236, 28);
    ctx.fillStyle = '#a1a1aa';
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillText('src  ›  components  ›  ClipboardCard.tsx  ›  GlassCard', edx + 18, y + 92);

    // Editor background
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(edx, y + 102, w - 48 - 236, h - 126 - 102 + 76);

    // Highlight active line
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    ctx.fillRect(edx + 50, y + 124 + 6 * 27 - 2, w - 48 - 236 - 140, 27);

    // Indent guides
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    for (let g = 0; g < 6; g++) {
      ctx.beginPath();
      ctx.moveTo(edx + 62 + g * 24, y + 115);
      ctx.lineTo(edx + 62 + g * 24, y + h - 50);
      ctx.stroke();
    }

    const K = '#c586c0';
    const B = '#569cd6';
    const T = '#4ec9b0';
    const S = '#ce9178';
    const F = '#dcdcaa';
    const V = '#9cdcfe';
    const G = '#6a9955';
    const P = '#d4d4d8';

    const code: Token[][] = [
      [
        { t: 'import ', c: K },
        { t: '{ memo, useState } ', c: V },
        { t: 'from ', c: K },
        { t: "'react'", c: S },
        { t: ';', c: P },
      ],
      [
        { t: 'import ', c: K },
        { t: '{ Pin, Copy, Trash2 } ', c: V },
        { t: 'from ', c: K },
        { t: "'lucide-react'", c: S },
        { t: ';', c: P },
      ],
      [],
      [{ t: '// Панель «Стекло» — живой буфер обмена в духе Windows Acrylic', c: G }],
      [
        { t: 'export const ', c: K },
        { t: 'GlassCard ', c: T },
        { t: '= ', c: P },
        { t: 'memo', c: F },
        { t: '(({ item, onPin }: Props) ', c: V },
        { t: '=> ', c: K },
        { t: '{', c: P },
      ],
      [{ t: '  const ', c: K }, { t: '[copied, setCopied] ', c: B }, { t: '= ', c: P }, { t: 'useState', c: F }, { t: '(', c: P }, { t: 'false', c: B }, { t: ');', c: P }],
      [{ t: '  const ', c: K }, { t: 'accent ', c: V }, { t: '= item.pinned ', c: V }, { t: '? ', c: P }, { t: "'#ffb86b'", c: S }, { t: " : '#38bdf8'", c: S }, { t: ';', c: P }],
      [
        { t: '  return ', c: K },
        { t: '(', c: P },
      ],
      [
        { t: '    <', c: P },
        { t: 'article', c: '#4ec9b0' },
        { t: ' className', c: '#9cdcfe' },
        { t: '=', c: P },
        { t: '"glass-card rounded-2xl transition-all duration-300"', c: S },
        { t: '>', c: P },
      ],
      [
        { t: '      <', c: P },
        { t: 'div', c: '#4ec9b0' },
        { t: ' style', c: V },
        { t: '={{ ', c: P },
        { t: 'backdropFilter', c: V },
        { t: ": ", c: P },
        { t: "'blur(40px) saturate(180%)'", c: S },
        { t: ' }}>', c: P },
      ],
      [
        { t: '        <', c: P },
        { t: 'Preview', c: T },
        { t: ' kind', c: V },
        { t: '={item.', c: P },
        { t: 'kind', c: V },
        { t: '} ', c: P },
        { t: 'accent', c: V },
        { t: '={accent} />', c: P },
      ],
      [
        { t: '        <', c: P },
        { t: 'Meta', c: T },
        { t: ' app', c: V },
        { t: '={item.', c: P },
        { t: 'app', c: V },
        { t: '} ', c: P },
        { t: 'time', c: V },
        { t: '={item.', c: P },
        { t: 'createdAt', c: V },
        { t: '} />', c: P },
      ],
      [
        { t: '      </', c: P },
        { t: 'div', c: '#4ec9b0' },
        { t: '>', c: P },
      ],
      [
        { t: '      <', c: P },
        { t: 'button', c: '#4ec9b0' },
        { t: ' onClick', c: V },
        { t: '={() => ', c: P },
        { t: 'onPin', c: V },
        { t: '(item.', c: P },
        { t: 'id', c: V },
        { t: ')}><', c: P },
        { t: 'Pin', c: T },
        { t: ' /></button>', c: P },
      ],
      [{ t: '    </article>', c: P }],
      [{ t: '  );', c: P }],
      [{ t: '});', c: P }],
      [],
      [{ t: '// Синхронизация с системным буфером Windows (CF_UNICODETEXT, CF_DIB)', c: G }],
    ];
    drawCodeLines(ctx, code, edx + 6, y + 124, 27, 14, true, 14);

    // Minimap
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x + w - 86, y + 74, 86, h - 98);
    for (let i = 0; i < 38; i++) {
      ctx.fillStyle = i % 4 === 0 ? 'rgba(197,134,192,0.35)' : i % 3 === 0 ? 'rgba(78,201,176,0.3)' : 'rgba(148,163,184,0.22)';
      ctx.fillRect(x + w - 78, y + 88 + i * 13, 24 + ((i * 37) % 42), 4);
    }

    // Status bar
    ctx.fillStyle = '#007acc';
    ctx.fillRect(x, y + h - 24, w, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillText('⎇ main*     ✕ 0   ⚠ 0', x + 14, y + h - 7);
    ctx.textAlign = 'right';
    ctx.fillText('Стр 21, Стл 14    Пробелы: 2    UTF-8    TypeScript React    Prettier   🔔', x + w - 12, y + h - 7);
    ctx.textAlign = 'left';
  } else if (kind === 'chat') {
    const x = 120;
    const y = 36;
    const w = W - 240;
    const h = H - 74;
    windowFrame(ctx, x, y, w, h, 'Telegram Desktop — Дизайн · Стекло', '#17212b', '#1f2c3a', 11);

    // Left sidebar
    ctx.fillStyle = '#1f2c3a';
    ctx.fillRect(x, y + 38, 330, h - 38);
    ctx.fillStyle = '#17212b';
    rr(ctx, x + 60, y + 54, 250, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#7f91a4';
    ctx.font = '14px "Segoe UI", sans-serif';
    ctx.fillText('Поиск', x + 78, y + 76);

    const chats = [
      { name: 'Дизайн · Стекло', msg: 'Кирилл: Вот вариант с янтарем…', time: '18:47', unread: 4, c1: '#38bdf8', c2: '#2563eb', init: 'ДС', sel: true },
      { name: 'Анна Смирнова', msg: 'Отправила скриншоты с панелью!', time: '18:31', unread: 2, c1: '#f472b6', c2: '#c026d3', init: 'АС' },
      { name: 'Frontend • СПб', msg: 'Дмитрий: backdrop-filter в Safari…', time: '18:12', unread: 0, c1: '#34d399', c2: '#059669', init: 'F' },
      { name: 'Максим (интеграция)', msg: 'Win+V перехватывается через Hotkey', time: '17:55', unread: 0, c1: '#fb923c', c2: '#ea580c', init: 'М' },
      { name: 'Сохранённое', msg: 'ssh deploy@spb-prod.internal', time: '17:20', unread: 0, c1: '#60a5fa', c2: '#3b82f6', init: '★' },
      { name: 'Вечерние огни СПб', msg: 'Артём: Фото Дворцового моста 🌉', time: '16:40', unread: 18, c1: '#a78bfa', c2: '#7c3aed', init: 'ОС' },
    ];
    chats.forEach((c, i) => {
      const cy = y + 106 + i * 76;
      if (c.sel) {
        ctx.fillStyle = '#2b5278';
        rr(ctx, x + 8, cy - 4, 314, 70, 10);
        ctx.fill();
      }
      const ag = ctx.createLinearGradient(x + 20, cy, x + 70, cy + 56);
      ag.addColorStop(0, c.c1);
      ag.addColorStop(1, c.c2);
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(x + 46, cy + 27, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '600 17px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.init, x + 46, cy + 34);
      ctx.textAlign = 'left';
      ctx.font = '600 14px "Segoe UI", sans-serif';
      ctx.fillText(c.name, x + 84, cy + 19);
      ctx.fillStyle = c.sel ? 'rgba(255,255,255,0.65)' : '#7f91a4';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText(c.msg, x + 84, cy + 44, 195);
      ctx.fillStyle = c.sel ? '#e2e8f0' : '#7f91a4';
      ctx.font = '11px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(c.time, x + 310, cy + 16);
      if (c.unread > 0) {
        ctx.fillStyle = c.sel ? '#38bdf8' : '#38bdf8';
        rr(ctx, x + 286, cy + 31, 24, 20, 10);
        ctx.fill();
        ctx.fillStyle = '#0b1929';
        ctx.textAlign = 'center';
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText(String(c.unread), x + 298, cy + 45);
      }
      ctx.textAlign = 'left';
    });

    // Chat header
    const cx = x + 330;
    ctx.fillStyle = '#1f2c3a';
    ctx.fillRect(cx, y + 38, w - 330, 58);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.moveTo(x + 330.5, y + 38);
    ctx.lineTo(x + 330.5, y + h);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '600 15px "Segoe UI", sans-serif';
    ctx.fillText('Дизайн · Стекло', cx + 26, y + 65);
    ctx.fillStyle = '#4cd98d';
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillText('12 участников · 4 в сети', cx + 26, y + 86);

    // Patterned chat bg
    ctx.fillStyle = '#0e1621';
    ctx.fillRect(cx, y + 96, w - 330, h - 96);

    const drawBubble = (
      bx: number,
      by: number,
      bw: number,
      bh: number,
      out: boolean,
      name?: string
    ) => {
      ctx.save();
      ctx.fillStyle = out ? '#2b5278' : '#1f2c3a';
      rr(ctx, bx, by, bw, bh, 14);
      ctx.fill();
      ctx.restore();
      if (name) {
        ctx.fillStyle = '#5ec2f7';
        ctx.font = '600 13px "Segoe UI", sans-serif';
        ctx.fillText(name, bx + 16, by + 24);
      }
    };

    // Message 1
    drawBubble(cx + 28, y + 118, 560, 92, false, 'Анна Смирнова');
    ctx.fillStyle = '#e5edf5';
    ctx.font = '14px "Segoe UI", sans-serif';
    ctx.fillText('Смотри, сделала два варианта стекла: холодная лазурь', cx + 44, y + 154);
    ctx.fillText('и тёплый янтарь для закреплённых карточек ✨', cx + 44, y + 178);
    ctx.fillStyle = '#7f91a4';
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.fillText('18:38', cx + 546, y + 198);

    // Message 2 (image preview bubble)
    drawBubble(cx + 28, y + 224, 560, 246, false, 'Анна Смирнова');
    // Mini glass mockup inside bubble
    const mx = cx + 44;
    const my = y + 240;
    ctx.save();
    rr(ctx, mx, my, 300, 190, 12);
    ctx.clip();
    const mg = ctx.createLinearGradient(mx, my, mx + 300, my + 190);
    mg.addColorStop(0, '#102544');
    mg.addColorStop(0.6, '#1d3a63');
    mg.addColorStop(1, '#4a2d18');
    ctx.fillStyle = mg;
    ctx.fillRect(mx, my, 300, 190);
    ctx.fillStyle = 'rgba(255,170,70,0.5)';
    ctx.filter = 'blur(14px)';
    ctx.beginPath();
    ctx.arc(mx + 235, my + 135, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.filter = 'none';
    // Glass card mock
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(ctx, mx + 24, my + 20, 252, 42, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    rr(ctx, mx + 24, my + 74, 252, 42, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,184,107,0.35)';
    ctx.strokeStyle = 'rgba(255,184,107,0.8)';
    rr(ctx, mx + 24, my + 126, 252, 46, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffb86b';
    ctx.fillRect(mx + 34, my + 140, 6, 18);
    ctx.restore();
    ctx.fillStyle = '#e5edf5';
    ctx.font = '13px "Segoe UI", sans-serif';
    ctx.fillText('Это каркас, но уже чувствуется материал :)', cx + 362, y + 330, 210);
    ctx.fillStyle = '#7f91a4';
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.fillText('18:40', cx + 540, y + 458);

    // Message 3 outgoing
    drawBubble(cx + 220, y + 486, 480, 82, true);
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px "Segoe UI", sans-serif';
    ctx.fillText('Принято! Добавлю «вдох» при открытии панели,', cx + 236, y + 518);
    ctx.fillText('живой поиск и накопление без перерисовки.', cx + 236, y + 542);
    ctx.fillStyle = '#8ec5ff';
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('18:45  ✓✓', cx + 684, y + 556);
    ctx.textAlign = 'left';

    // Message 4 outgoing with code
    drawBubble(cx + 300, y + 582, 400, 92, true);
    ctx.fillStyle = '#142d46';
    rr(ctx, cx + 312, y + 594, 376, 66, 9);
    ctx.fill();
    ctx.font = '13px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('backdrop-filter:', cx + 326, y + 624);
    ctx.fillStyle = '#fcd34d';
    ctx.fillText('blur(40px) saturate(180%);', cx + 462, y + 624);
    ctx.fillStyle = '#8ec5ff';
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('18:47  ✓✓', cx + 684, y + 664);
    ctx.textAlign = 'left';

    // Reply box
    ctx.fillStyle = '#1f2c3a';
    ctx.fillRect(cx, y + h - 66, w - 330, 66);
    ctx.fillStyle = '#17212b';
    rr(ctx, cx + 20, y + h - 54, w - 370, 42, 20);
    ctx.fill();
    ctx.fillStyle = '#7f91a4';
    ctx.font = '14px "Segoe UI", sans-serif';
    ctx.fillText('Написать сообщение...', cx + 42, y + h - 28);
  } else if (kind === 'terminal') {
    const x = 80;
    const y = 50;
    const w = W - 160;
    const h = H - 104;
    windowFrame(ctx, x, y, w, h, 'Windows PowerShell — Терминал Windows', '#0c0c0c', '#181818', 10);

    // Tab strip
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(x + 170, y + 5, 250, 30);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x + 178, y + 15, 12, 12);
    ctx.fillStyle = '#e5e7eb';
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillText('Windows PowerShell', x + 200, y + 25);
    ctx.fillStyle = '#a1a1aa';
    ctx.fillText('Ubuntu (WSL)', x + 446, y + 25);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillText('＋', x + 552, y + 26);

    // Terminal body slightly translucent dark
    ctx.fillStyle = '#0c0c0c';
    ctx.fillRect(x + 1, y + 38, w - 2, h - 40);

    const lines: { t: string; c: string }[] = [
      { t: 'Windows PowerShell', c: '#f9fafb' },
      { t: '(C) Корпорация Майкрософт (Microsoft Corporation). Все права защищены.', c: '#d1d5db' },
      { t: '', c: '#fff' },
      { t: 'PS C:\\Users\\Alex\\Projects\\glass-panel> git status', c: '#fbbf24' },
      { t: 'On branch main', c: '#f3f4f6' },
      { t: 'Your branch is ahead of \'origin/main\' by 2 commits.', c: '#f3f4f6' },
      { t: '  (use "git push" to publish your local commits)', c: '#9ca3af' },
      { t: '', c: '#fff' },
      { t: 'PS C:\\Users\\Alex\\Projects\\glass-panel> npm run build', c: '#fbbf24' },
      { t: '', c: '#fff' },
      { t: '> glass-panel@1.4.0 build', c: '#e5e7eb' },
      { t: '> tsc && vite build', c: '#cbd5e1' },
      { t: '', c: '#fff' },
      { t: '  VITE v7.3.7  ready in 218 ms', c: '#38bdf8' },
      { t: '', c: '#fff' },
      { t: '  ✓ 146 modules transformed.', c: '#4ade80' },
      { t: '  dist/index.html                   412.18 kB │ gzip: 118.44 kB', c: '#e5e7eb' },
      { t: '  dist/assets/index-9F2a.css         68.72 kB │ gzip:  14.12 kB', c: '#38bdf8' },
      { t: '  dist/assets/index-C8pL.js         286.40 kB │ gzip:  92.61 kB', c: '#a78bfa' },
      { t: '  ✓ built in 1.34s', c: '#4ade80' },
      { t: '', c: '#fff' },
      { t: 'PS C:\\Users\\Alex\\Projects\\glass-panel> Set-Clipboard -Value "Акрил + янтарь — релиз 2.4 готов"', c: '#fbbf24' },
      { t: '', c: '#fff' },
      { t: 'PS C:\\Users\\Alex\\Projects\\glass-panel> ', c: '#fbbf24' },
    ];
    ctx.font = '18px "JetBrains Mono", Consolas, monospace';
    ctx.textBaseline = 'middle';
    lines.forEach((l, i) => {
      ctx.fillStyle = l.c;
      ctx.fillText(l.t, x + 28, y + 76 + i * 30);
    });
    // Cursor block
    ctx.fillStyle = 'rgba(251,191,36,0.85)';
    ctx.fillRect(x + 28 + 35 * 11, y + 76 + (lines.length - 1) * 30 - 10, 11, 22);

    // Taskbar hint drawn inside screenshot for realism
    ctx.fillStyle = 'rgba(16,28,48,0.92)';
    ctx.fillRect(0, H - 44, W, 44);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i === 0 ? '#38bdf8' : 'rgba(255,255,255,0.4)';
      rr(ctx, W / 2 - 110 + i * 48, H - 31, 22, 22, 5);
      ctx.fill();
    }
  } else if (kind === 'design') {
    const x = 30;
    const y = 26;
    const w = W - 60;
    const h = H - 56;
    windowFrame(ctx, x, y, w, h, 'Figma — Стекло · Sidebar Design System', '#1e1e1e', '#2c2c2c', 10);

    // Left layers
    ctx.fillStyle = '#2c2c2c';
    ctx.fillRect(x, y + 38, 232, h - 38);
    ctx.fillStyle = '#e5e5e5';
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.fillText('Слои', x + 16, y + 62);
    ctx.fillStyle = '#b3b3b3';
    ctx.font = '12px "Segoe UI", sans-serif';
    const layers = [
      '▾  ▣ Sidebar / Acrylic',
      '   ▾  Header / Логотип',
      '   ▸  Input / Поиск',
      '   ▸  Tabs / Фильтры',
      '   ▾  Frame / Cards',
      '      ▣ Card / Код · TS',
      '      ▣ Card / Изображение',
      '      ▣ Card / Ссылка',
      '   ▣ Section / Закреплено ★',
      '   ▸  Footer / Хранилище',
    ];
    layers.forEach((l, i) => {
      const ly = y + 96 + i * 28;
      if (i === 0) {
        ctx.fillStyle = 'rgba(13,153,255,0.28)';
        ctx.fillRect(x, ly - 18, 232, 26);
        ctx.fillStyle = '#e5e5e5';
      } else {
        ctx.fillStyle = l.includes('★') ? '#fbbf24' : '#b3b3b3';
      }
      ctx.fillText(l, x + 12, ly);
    });

    // Canvas area
    const cvx = x + 232;
    const cvw = w - 232 - 248;
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(cvx, y + 38, cvw, h - 38);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    for (let gx = cvx + 12; gx < cvx + cvw; gx += 20) {
      for (let gy = y + 50; gy < y + h - 12; gy += 20) {
        ctx.fillRect(gx, gy, 1.2, 1.2);
      }
    }

    // Draw two artboards with wallpaper behind glass!
    const artboards = [
      { ax: cvx + 46, label: 'Sidebar — Лазурный вечер (400 × 640)', warm: false },
      { ax: cvx + 466, label: 'Sidebar — Янтарный акцент (400 × 640)', warm: true },
    ];
    artboards.forEach((ab) => {
      ctx.fillStyle = '#d4d4d8';
      ctx.font = '600 12px "Segoe UI", sans-serif';
      ctx.fillText(ab.label, ab.ax, y + 80);

      ctx.save();
      rr(ctx, ab.ax, y + 96, 360, 610, 26);
      ctx.clip();
      // Wallpaper inside artboard
      const wg = ctx.createLinearGradient(ab.ax, y + 96, ab.ax + 360, y + 706);
      wg.addColorStop(0, ab.warm ? '#2d1d10' : '#0b2340');
      wg.addColorStop(1, ab.warm ? '#4a2a12' : '#1c1d45');
      ctx.fillStyle = wg;
      ctx.fillRect(ab.ax, y + 96, 360, 610);
      ctx.filter = 'blur(22px)';
      ctx.fillStyle = 'rgba(255, 170, 60, 0.85)';
      ctx.beginPath();
      ctx.arc(ab.ax + 300, y + 260, 70, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ab.warm ? 'rgba(56,189,248,0.7)' : 'rgba(255,150,60,0.65)';
      ctx.beginPath();
      ctx.arc(ab.ax + 60, y + 480, 75, 0, Math.PI * 2);
      ctx.fill();
      ctx.filter = 'none';

      // Frosted layer
      ctx.fillStyle = 'rgba(22, 38, 64, 0.62)';
      ctx.fillRect(ab.ax, y + 96, 360, 610);
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.strokeRect(ab.ax + 0.5, y + 96.5, 359, 609);

      // Search bar mock
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      rr(ctx, ab.ax + 22, y + 122, 316, 38, 10);
      ctx.fill();

      // Pills
      for (let p = 0; p < 4; p++) {
        ctx.fillStyle = p === 0 ? (ab.warm ? '#ffb86b' : '#38bdf8') : 'rgba(255,255,255,0.12)';
        rr(ctx, ab.ax + 22 + p * 82, y + 176, p === 0 ? 70 : 72, 26, 13);
        ctx.fill();
      }

      // Cards
      for (let c = 0; c < 4; c++) {
        const cy = y + 222 + c * 116;
        ctx.fillStyle = c === 2 ? 'rgba(255,184,107,0.16)' : 'rgba(255,255,255,0.1)';
        ctx.strokeStyle = c === 2 ? 'rgba(255,184,107,0.6)' : 'rgba(255,255,255,0.14)';
        rr(ctx, ab.ax + 22, cy, 316, 102, 16);
        ctx.fill();
        ctx.stroke();
        // lines
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        rr(ctx, ab.ax + 38, cy + 18, 160 - c * 15, 9, 4);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        rr(ctx, ab.ax + 38, cy + 38, 230, 7, 3.5);
        rr(ctx, ab.ax + 38, cy + 54, 190, 7, 3.5);
      }
      ctx.restore();
    });

    // Right inspect panel
    const px = x + w - 248;
    ctx.fillStyle = '#2c2c2c';
    ctx.fillRect(px, y + 38, 248, h - 38);
    ctx.fillStyle = '#ffffff';
    rr(ctx, px + 18, y + 52, 44, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#1e1e1e';
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.fillText('Дизайн', px + 23, y + 69);
    ctx.fillStyle = '#b3b3b3';
    ctx.fillText('Режим', px + 84, y + 69);

    ctx.fillStyle = '#e5e5e5';
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillText('Заливка', px + 18, y + 122);
    ctx.fillStyle = '#1b2a4a';
    rr(ctx, px + 18, y + 136, 28, 28, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.stroke();
    ctx.fillStyle = '#e5e5e5';
    ctx.fillText('#1B2A4A', px + 58, y + 155);
    ctx.fillStyle = '#a3a3a3';
    ctx.fillText('72%', px + 172, y + 155);

    ctx.fillStyle = '#e5e5e5';
    ctx.fillText('Эффекты', px + 18, y + 212);
    ctx.fillStyle = '#383838';
    rr(ctx, px + 16, y + 224, 216, 74, 8);
    ctx.fill();
    ctx.fillStyle = '#d4d4d8';
    ctx.fillText('Размытие фона', px + 28, y + 248);
    ctx.fillText('40', px + 180, y + 248);
    ctx.fillText('Тень слоя', px + 28, y + 280);

    ctx.fillStyle = '#e5e5e5';
    ctx.fillText('Палитра проекта', px + 18, y + 344);
    const sw = ['#38bdf8', '#ffb86b', '#1b2a4a', '#ffffff'];
    sw.forEach((s, i) => {
      ctx.fillStyle = s;
      rr(ctx, px + 18 + i * 54, y + 360, 42, 42, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.stroke();
    });
  }

  // Format label tiny corner for dimensions realism? Keep clean.
  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  const res = { dataUrl, width: W, height: H };
  cache.set(kind, res);
  return res;
}

export function blobToResizedDataUrl(
  blob: Blob,
  maxDim = 1440,
  mime: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality = 0.86
): Promise<{ dataUrl: string; width: number; height: number; bytes: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      let { naturalWidth: w, naturalHeight: h } = img;
      if (w > maxDim || h > maxDim) {
        const scale = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * scale);
        h = Math.round(h * scale);
      }
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      if (mime === 'image/jpeg') {
        ctx.fillStyle = '#0e192d';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      const dataUrl = c.toDataURL(mime, quality);
      resolve({ dataUrl, width: w, height: h, bytes: Math.round((dataUrl.length - 23) * 0.75) });
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} МБ`;
  return `${Math.max(1, Math.round(bytes / 1024))} КБ`;
}
