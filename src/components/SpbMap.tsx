import React, { useMemo, useRef, useState } from 'react';
import { Copy, Check, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

// Coordinates of Nevsky Prospekt on local canvas (1240 x 920)
const NS = {
  ax: 352,
  ay: 446,
  bx: 1115,
  by: 832,
};
const LEN = Math.hypot(NS.bx - NS.ax, NS.by - NS.ay);
const ux = (NS.bx - NS.ax) / LEN;
const uy = (NS.by - NS.ay) / LEN;
const nx = uy; // NE normal
const ny = -ux;

function nev(t: number, off = 0) {
  return { x: NS.ax + (NS.bx - NS.ax) * t + nx * off, y: NS.ay + (NS.by - NS.ay) * t + ny * off };
}

function ptsToPath(pts: { x: number; y: number }[]) {
  if (!pts.length) return '';
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
}

export interface MapRoute {
  id: string;
  name: string;
  time: string;
  distance: string;
  color: string;
  path: string;
  startLabel: string;
  endLabel: string;
  start: { x: number; y: number };
  end: { x: number; y: number };
}

const ROUTES: MapRoute[] = [
  {
    id: 'hermitage',
    name: 'К Эрмитажу',
    time: '12 мин',
    distance: '950 м',
    color: '#ffb86b',
    startLabel: 'Адмиралтейство',
    endLabel: 'Дворцовая пл. · Зимний дворец',
    start: nev(0.01, -38),
    end: { x: 368, y: 352 },
    path: `M ${nev(0.01, -38).x} ${nev(0.01, -38).y} L 348 432 L 362 396 L 368 352`,
  },
  {
    id: 'nevsky',
    name: 'По Невскому',
    time: '19 мин',
    distance: '1,5 км',
    color: '#38bdf8',
    startLabel: 'Адмиралтейство',
    endLabel: 'Спас на Крови · Гостиный двор',
    start: nev(0.01, 0),
    end: nev(0.26, 34),
    path: (() => {
      const a = nev(0.0, 0);
      const m = nev(0.18, 0);
      const end = nev(0.25, 26);
      return `M ${a.x} ${a.y} L ${m.x} ${m.y} L ${end.x} ${end.y}`;
    })(),
  },
  {
    id: 'vasily',
    name: 'На Васильевский',
    time: '22 мин',
    distance: '1,8 км',
    color: '#34d399',
    startLabel: 'Эрмитаж · Дворцовая пл.',
    endLabel: 'Стрелка В.О. · Биржа',
    start: { x: 368, y: 352 },
    end: { x: 316, y: 238 },
    path: 'M 368 352 L 352 332 L 334 282 L 318 244 L 306 232',
  },
];

interface Landmark {
  id: string;
  name: string;
  short: string;
  address: string;
  desc: string;
  x: number;
  y: number;
  major?: boolean;
}

const LANDMARKS: Landmark[] = [
  { id: 'hermitage', name: 'Государственный Эрмитаж', short: 'Эрмитаж', address: 'Дворцовая наб., 38', desc: 'Зимний дворец — главный дворцовый ансамбль имперского Петербурга на берегу Невы.', x: 368, y: 350, major: true },
  { id: 'fortress', name: 'Петропавловская крепость', short: 'Петропавловская крепость', address: 'Петропавловская крепость, 3', desc: 'Историческое сердце Петербурга. Шпиль собора устремлён в небо над Невой.', x: 352, y: 130, major: true },
  { id: 'isaac', name: 'Исаакиевский собор', short: 'Исаакий', address: 'Исаакиевская пл., 4', desc: 'Монументальный храм с позолоченным куполом и панорамной колоннадой.', x: 158, y: 462, major: true },
  { id: 'kazan', name: 'Казанский собор', short: 'Казанский собор', address: 'Казанская пл., 2', desc: 'Парадная колоннада Воронихина на юго-западной стороне Невского проспекта.', x: nev(0.118, -54).x, y: nev(0.118, -54).y, major: true },
  { id: 'spilled', name: 'Спас на Крови', short: 'Спас на Крови', address: 'наб. канала Грибоедова, 2Б', desc: 'Русский сказочный силуэт из цветной мозаики на берегу канала Грибоедова.', x: 528, y: 562, major: true },
  { id: 'gostiny', name: 'Гостиный двор', short: 'Гостиный двор', address: 'Невский пр., 35', desc: 'Огромный торговый квартал XVIII века между Невским и Садовой улицей.', x: nev(0.295, 46).x, y: nev(0.295, 46).y },
  { id: 'strelka', name: 'Стрелка В.О.', short: 'Стрелка В.О.', address: 'Биржевая пл., 2', desc: 'Ростральные колонны и Биржа на мысе Васильевского острова.', x: 316, y: 244, major: true },
];

export const MAP_ROUTE_DATA = ROUTES;

interface Props {
  compact?: boolean;
  interactive?: boolean;
  showMetro?: boolean;
  showLabels?: boolean;
  showRoute?: boolean;
  routeId?: string;
  onCopyAddress?: (text: string) => void;
}

export const SpbMap: React.FC<Props> = ({
  compact = false,
  interactive = false,
  showMetro = true,
  showLabels = true,
  showRoute = true,
  routeId = 'hermitage',
  onCopyAddress,
}) => {
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState({ x: 560, y: 470 });
  const [selected, setSelected] = useState<string | null>(null);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; cx: number; cy: number; moved: boolean } | null>(null);

  const baseW = compact ? 1160 : 1240;
  const baseH = compact ? 820 : 920;
  const fullW = baseW / zoom;
  const fullH = baseH / zoom;
  const viewBox = compact
    ? `180 200 ${baseW} ${baseH}`
    : `${(center.x - fullW / 2).toFixed(1)} ${(center.y - fullH / 2).toFixed(1)} ${fullW.toFixed(1)} ${fullH.toFixed(1)}`;

  const route = ROUTES.find((r) => r.id === routeId) || ROUTES[0];

  // Geometric river polylines
  const nevaMain = useMemo(
    () =>
      ptsToPath([
        { x: 1300, y: 815 },
        { x: 1125, y: 730 },
        { x: 985, y: 600 },
        { x: 848, y: 478 },
        { x: 700, y: 378 },
        { x: 560, y: 315 },
        { x: 432, y: 262 },
      ]),
    []
  );
  const bolshayaNeva = useMemo(
    () => ptsToPath([{ x: 452, y: 264 }, { x: 310, y: 308 }, { x: 185, y: 358 }, { x: 40, y: 392 }, { x: -90, y: 422 }]),
    []
  );
  const nevaBayBranch = useMemo(
    () => ptsToPath([{ x: 432, y: 262 }, { x: 310, y: 235 }, { x: 165, y: 228 }, { x: 0, y: 216 }, { x: -120, y: 205 }]),
    []
  );
  const nevka = useMemo(
    () => ptsToPath([{ x: 426, y: 256 }, { x: 335, y: 188 }, { x: 235, y: 102 }, { x: 110, y: 10 }, { x: 10, y: -70 }]),
    []
  );
  const moika = useMemo(
    () =>
      ptsToPath([
        { x: 638, y: 462 },
        { x: 570, y: 454 },
        { x: 505, y: 464 },
        nev(0.065, 0),
        { x: 336, y: 508 },
        { x: 248, y: 532 },
        { x: 218, y: 488 },
        { x: 206, y: 430 },
        { x: 205, y: 360 },
      ]),
    []
  );
  const fontanka = useMemo(
    () =>
      ptsToPath([
        { x: 674, y: 396 },
        { x: 652, y: 448 },
        { x: 632, y: 492 },
        { x: nev(0.31, 0).x, y: nev(0.31, 0).y },
        { x: 568, y: 638 },
        { x: 552, y: 706 },
        { x: 538, y: 748 },
        { x: 515, y: 845 },
        { x: 498, y: 940 },
      ]),
    []
  );
  const griboedov = useMemo(() => {
    const b = nev(0.18, 0);
    return ptsToPath([
      { x: 505, y: 466 },
      { x: b.x, y: b.y },
      { x: b.x - 18, y: b.y + 68 },
      { x: 405, y: 664 },
      { x: 432, y: 718 },
      { x: 545, y: 742 },
    ]);
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    if (!interactive) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, cx: center.x, cy: center.y, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!interactive || !dragRef.current) return;
    const d = dragRef.current;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.abs(dx) + Math.abs(dy) > 5) d.moved = true;
    const scaleFactor = fullW / ((e.currentTarget as HTMLElement).clientWidth || 800);
    setCenter({
      x: Math.max(80, Math.min(1100, d.cx - dx * scaleFactor)),
      y: Math.max(40, Math.min(860, d.cy - dy * scaleFactor)),
    });
  };
  const onPointerUp = () => {
    dragRef.current = null;
  };

  const selectedLm = LANDMARKS.find((l) => l.id === selected);

  // Metro line coordinates
  const mNevskyBlue = nev(0.178, -22);
  const mGostGreen = nev(0.25, 42);
  const mVosstRed = nev(0.665, -12);
  const mMayGreen = nev(0.715, 18);
  const mVladRed = nev(0.5, -100);

  const line2Blue = ptsToPath([
    { x: 420, y: -40 },
    { x: 405, y: 78 },
    { x: mNevskyBlue.x + 20, y: mNevskyBlue.y - 130 },
    { x: mNevskyBlue.x, y: mNevskyBlue.y },
    { x: 430, y: 590 },
    { x: 405, y: 664 },
    { x: 390, y: 930 },
  ]);
  const line1Red = ptsToPath([
    { x: 1130, y: 420 },
    { x: 1020, y: 560 },
    { x: mVosstRed.x, y: mVosstRed.y },
    { x: mVladRed.x, y: mVladRed.y },
    { x: 565, y: 935 },
  ]);
  const line3Green = ptsToPath([
    { x: 60, y: 352 },
    { x: 150, y: 336 },
    { x: 355, y: 315 },
    { x: mGostGreen.x, y: mGostGreen.y },
    { x: mMayGreen.x, y: mMayGreen.y },
    { x: 1210, y: 895 },
  ]);

  // Highlight Nevsky street ribbon
  const nevskyPath = `M ${NS.ax - ux * 26} ${NS.ay - uy * 26} L ${NS.bx} ${NS.by}`;

  return (
    <div className={`relative overflow-hidden bg-[#101c2e] ${compact ? 'h-full w-full' : 'h-full w-full'}`}>
      <svg
        viewBox={viewBox}
        className={`w-full h-full ${interactive ? (dragRef.current?.moved ? 'cursor-grabbing' : 'cursor-grab') : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="spb-blocks" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(-26)">
            <rect width="34" height="34" fill="#16243a" />
            <rect x="2.5" y="2.5" width="29" height="29" rx="2" fill="#1b2d47" />
            <rect x="7" y="7" width="11" height="8" fill="#1f324f" opacity=".6" />
            <rect x="20" y="18" width="8" height="10" fill="#1f324f" opacity=".45" />
          </pattern>
          <linearGradient id="spb-water" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1b4f79" />
            <stop offset="0.5" stopColor="#175079" />
            <stop offset="1" stopColor="#133e63" />
          </linearGradient>
          <filter id="route-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Base land with urban blocks */}
        <rect x="-300" y="-300" width="2000" height="1700" fill="#121d2f" />
        <rect x="-300" y="-300" width="2000" height="1700" fill="url(#spb-blocks)" opacity="0.82" />

        {/* Vasilyevsky grid lines hint */}
        <g stroke="#283b58" strokeWidth="3" opacity=".6">
          <path d="M 45 268 L -50 340" />
          <path d="M 60 255 L -35 315" />
          <path d="M 80 248 L -5 295" />
          <path d="M 102 242 L 22 280" />
          <path d="M 125 238 L 52 266" />
        </g>

        {/* Parks */}
        <g fill="#17473c" stroke="#225e4c" strokeWidth="1.5">
          {/* Letny Sad */}
          <polygon points="545,372 634,382 630,444 546,438" />
          {/* Marsovo pole */}
          <polygon points="456,384 530,376 528,444 460,448" fill="#1d5444" />
          {/* Mikhailovsky garden */}
          <polygon points="530,446 582,446 580,470 534,472" fill="#1b5242" />
          {/* Aleksandrovsky sad (around Admiralty) */}
          <polygon points="246,424 306,408 336,446 272,472" />
          {/* Mikhailovsky park / Iskustv */}
          <polygon points="430,510 452,504 456,528 434,532" fill="#1d5444" />
          {/* Yusupov */}
          <polygon points="508,790 548,784 548,826 502,830" />
          {/* Mars & field greenery north of Neva */}
          <polygon points="435,90 520,80 540,175 455,188" fill="#18473c" opacity=".75" />
        </g>

        {/* Secondary roads */}
        <g fill="none" stroke="#314766" strokeWidth="4.5" strokeLinecap="round" opacity=".85">
          {/* Gorokhovaya */}
          <path d={`M ${nev(0.06, -20).x} ${nev(0.06, -20).y} L 276 598`} />
          {/* Sadovaya */}
          <path d={`M ${nev(0.21, 88).x} ${nev(0.21, 88).y} L ${nev(0.36, 98).x} ${nev(0.36, 98).y} L 405 664`} />
          {/* Vladimirsky prospekt (parallel SW) */}
          <path d={`M ${nev(0.18, -96).x} ${nev(0.18, -96).y} L ${nev(0.66, -106).x} ${nev(0.66, -106).y}`} strokeWidth="7" />
          {/* Liteyny prospekt NE */}
          <path d={`M ${nev(0.365, 0).x} ${nev(0.365, 0).y} L 742 440`} strokeWidth="8" />
          {/* Ligovsky prospekt */}
          <path d={`M ${nev(0.67, 0).x} ${nev(0.67, 0).y} L 1160 520`} strokeWidth="8" />
          {/* Millionnaya ul */}
          <path d="M 300 335 L 438 318" strokeWidth="3.5" />
          {/* Nevsky avenue parallel Luzhskaya? Nevsky houses blocks */}
          <path d={`M ${nev(0.28, -52).x} ${nev(0.28, -52).y} L ${nev(0.5, -60).x} ${nev(0.5, -60).y}`} strokeWidth="3" opacity=".55" />
          {/* Kronverksky prospekt */}
          <path d="M 310 70 L 510 60 L 545 160" strokeWidth="5" />
          {/* V.O. Sredny pr */}
          <path d="M 312 242 L 60 316 L -60 350" strokeWidth="6" />
        </g>

        {/* Water bodies */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* River banks darker rim */}
          <path d={nevaMain} stroke="#0e2d48" strokeWidth="102" />
          <path d={bolshayaNeva} stroke="#0e2d48" strokeWidth="94" />
          <path d={nevaBayBranch} stroke="#0e2d48" strokeWidth="70" />
          <path d={nevka} stroke="#0e2d48" strokeWidth="44" />
          {/* Water fill */}
          <path d={nevaMain} stroke="url(#spb-water)" strokeWidth="96" />
          <path d={bolshayaNeva} stroke="url(#spb-water)" strokeWidth="88" />
          <path d={nevaBayBranch} stroke="url(#spb-water)" strokeWidth="64" />
          <path d={nevka} stroke="url(#spb-water)" strokeWidth="38" />

          {/* Fontanka, Moika, Griboedov */}
          <path d={fontanka} stroke="#17476e" strokeWidth="24" />
          <path d={moika} stroke="#17476e" strokeWidth="15" />
          <path d={griboedov} stroke="#17476e" strokeWidth="11" />
          {/* Lebyazhya kanavka */}
          <path d="M 534 362 L 532 438" stroke="#17476e" strokeWidth="7" />
          {/* Kryukov canal */}
          <path d="M 470 462 L 446 556 L 424 630" stroke="#17476e" strokeWidth="8" />
        </g>

        {/* Hare Island (Zayachy island) bump */}
        <ellipse cx="352" cy="128" rx="62" ry="40" fill="#1b2d47" stroke="#28527a" strokeWidth="2.5" />

        {/* Bridges */}
        <g stroke="#5c789b" strokeWidth="8" strokeLinecap="butt">
          {/* Palace bridge */}
          <line x1="344" y1="334" x2="332" y2="248" />
          {/* Liteyny bridge */}
          <line x1="742" y1="440" x2="774" y2="352" />
          {/* Troitsky bridge */}
          <line x1="540" y1="322" x2="556" y2="250" />
          {/* Blagoveshchensky bridge */}
          <line x1="148" y1="356" x2="182" y2="252" />
          {/* Nevsky bridges on rivers */}
          <line x1={nev(0.065, -8).x - nx * 8} y1={nev(0.065, -8).y - ny * 8} x2={nev(0.065, 8).x + nx * 8} y2={nev(0.065, 8).y + ny * 8} stroke="#7b97bd" strokeWidth="13" />
          <line x1={nev(0.18, 0).x} y1={nev(0.18, 0).y} x2={nev(0.18, 0).x + 1} y2={nev(0.18, 0).y + 1} stroke="transparent" strokeWidth="2" />
        </g>
        {/* Bridge crossings over canal */}
        <circle cx={nev(0.18, 0).x} cy={nev(0.18, 0).y} r="8" fill="#486585" />
        <circle cx={nev(0.31, 0).x} cy={nev(0.31, 0).y} r="10" fill="#3d5b80" />

        {/* Nevsky Prospekt highlighted */}
        <path d={nevskyPath} stroke="#5a4b36" strokeWidth="20" strokeLinecap="round" opacity=".65" />
        <path d={nevskyPath} stroke="#d69a52" strokeWidth="9" strokeLinecap="round" opacity=".88" />

        {/* Buildings of landmarks */}
        <g>
          {/* Winter Palace (Hermitage) */}
          <g transform="translate(368 350) rotate(-13)">
            <rect x="-52" y="-17" width="104" height="34" rx="3" fill="#3c8a84" stroke="#7ee0d4" strokeWidth="1.4" />
            <rect x="-42" y="-10" width="84" height="20" fill="#2b6c69" opacity=".55" />
          </g>
          {/* General Staff wing */}
          <g transform="translate(374 420) rotate(24)">
            <rect x="-56" y="-9" width="112" height="18" rx="2" fill="#263c59" stroke="#456282" strokeWidth="1" />
          </g>
          {/* Admiralty */}
          <g transform="translate(304 426) rotate(-20)">
            <rect x="-30" y="-22" width="60" height="44" rx="2" fill="#d9b558" opacity=".85" />
            <rect x="-20" y="-14" width="40" height="28" fill="#152238" />
            <rect x="-5" y="-5" width="10" height="10" fill="#ffd86b" />
          </g>
          {/* St Isaac's square */}
          <circle cx="164" cy="464" r="36" fill="#22344f" stroke="#3a5273" strokeWidth="1.5" />
          <circle cx="164" cy="464" r="15" fill="#d4af5a" stroke="#ffe29a" strokeWidth="1.5" />
          {/* Kazan cathedral + colonnade */}
          <path
            d={`M ${nev(0.118, -30).x} ${nev(0.118, -30).y} A 32 32 0 0 0 ${nev(0.135, -56).x} ${nev(0.135, -56).y}`}
            fill="none"
            stroke="#e0b866"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx={nev(0.12, -56).x} cy={nev(0.12, -56).y} r="13" fill="#c99b4c" stroke="#ffe3a3" strokeWidth="1.3" />
          {/* Dom Knigi */}
          <g transform={`translate(${nev(0.18, 34).x} ${nev(0.18, 34).y}) rotate(27)`}>
            <rect x="-14" y="-12" width="28" height="24" rx="3" fill="#8aa4c4" />
            <circle cx="0" cy="0" r="7" fill="#bfe8ff" />
          </g>
          {/* Gostiny Dvor block */}
          <g transform={`translate(${nev(0.29, 48).x} ${nev(0.29, 48).y}) rotate(26.5)`}>
            <rect x="-66" y="-22" width="132" height="44" rx="4" fill="#334b6d" stroke="#6d8bb5" strokeWidth="1.6" />
            <rect x="-50" y="-11" width="100" height="22" rx="2" fill="#1b2c45" />
          </g>
          {/* Spas na Krovi */}
          <circle cx="528" cy="562" r="11" fill="#d97745" stroke="#ffd6a5" strokeWidth="1.5" />
          {/* Anichkov palace */}
          <g transform={`translate(${nev(0.335, 44).x} ${nev(0.335, 44).y}) rotate(26.5)`}>
            <rect x="-34" y="-12" width="68" height="24" rx="2" fill="#8d5874" stroke="#d291ad" strokeWidth="1" />
          </g>
          {/* Moscow railway station */}
          <g transform={`translate(${nev(0.67, 48).x} ${nev(0.67, 48).y}) rotate(27)`}>
            <rect x="-42" y="-16" width="84" height="32" rx="3" fill="#c8a557" stroke="#ffe1a1" strokeWidth="1.2" />
          </g>
          {/* Vosstaniya square */}
          <circle cx={nev(0.665, 4).x} cy={nev(0.665, 4).y} r="26" fill="#2c3f5c" opacity=".7" />
          {/* Lavra */}
          <rect x="1046" y="772" width="54" height="44" rx="8" fill="#254a43" stroke="#c8a557" strokeWidth="1.5" transform="rotate(-24 1073 794)" />
          {/* Exchange & Rostral columns */}
          <rect x="306" y="234" width="24" height="20" rx="3" fill="#8b3d3d" stroke="#e27a7a" strokeWidth="1" />
          <circle cx="336" cy="228" r="4" fill="#ffd166" />
          <circle cx="334" cy="256" r="4" fill="#ffd166" />
          {/* Fortress star */}
          <polygon
            points={Array.from({ length: 12 })
              .map((_, i) => {
                const ang = (i * Math.PI) / 6;
                const r = i % 2 === 0 ? 36 : 22;
                return `${(352 + Math.cos(ang) * r).toFixed(1)},${(130 + Math.sin(ang) * r * 0.78).toFixed(1)}`;
              })
              .join(' ')}
            fill="#2f4f63"
            stroke="#8ecae6"
            strokeWidth="1.5"
          />
          <circle cx="352" cy="130" r="7" fill="#ffd166" />
          {/* Kirov/Letny sad inner detail */}
          <g stroke="#3a8b6f" strokeWidth="1.5" opacity=".65">
            <line x1="565" y1="374" x2="566" y2="438" />
            <line x1="590" y1="377" x2="591" y2="441" />
            <line x1="615" y1="380" x2="615" y2="442" />
            <line x1="548" y1="404" x2="632" y2="412" />
          </g>
        </g>

        {/* River & street labels */}
        {showLabels && (
          <g pointerEvents="none">
            <text fill="#7ec8f2" fontSize="27" fontStyle="italic" fontWeight="600" letterSpacing="10" opacity=".9">
              <textPath href="#riv-label-path" startOffset="12%">
                Н Е В А
              </textPath>
            </text>
            <path id="riv-label-path" d="M 930 575 L 560 308" fill="none" stroke="none" />
            <text fill="#7ec8f2" fontSize="15" fontStyle="italic" opacity=".85">
              <textPath href="#neva-branch-label" startOffset="22%">
                Большая Нева
              </textPath>
            </text>
            <path id="neva-branch-label" d="M 295 336 L 60 428" fill="none" stroke="none" />
            <text fill="#7ec8f2" fontSize="13" fontStyle="italic" opacity=".8">
              <textPath href="#nevka-label" startOffset="18%">
                Большая Невка
              </textPath>
            </text>
            <path id="nevka-label" d="M 262 128 L 150 32" fill="none" stroke="none" />

            <text fill="#ffd394" fontSize="16" fontWeight="600" letterSpacing="1.6" opacity=".95">
              <textPath href="#nevsky-label" startOffset="29%">
                Невский проспект
              </textPath>
            </text>
            <path id="nevsky-label" d={`M ${nev(0.38, -17).x} ${nev(0.38, -17).y} L ${nev(0.85, -17).x} ${nev(0.85, -17).y}`} fill="none" />

            {!compact && (
              <>
                <text x="595" y="415" fill="#8be3c2" fontSize="12" fontWeight="600" transform="rotate(6 595 415)">
                  Летний сад
                </text>
                <text x="466" y="422" fill="#8be3c2" fontSize="11.5" fontWeight="600" transform="rotate(-5 466 422)">
                  Марсово поле
                </text>
                <text x="80" y="330" fill="#9cb3d4" fontSize="12.5" fontWeight="600">
                  Васильевский остр.
                </text>
                <text x="490" y="82" fill="#9cb3d4" fontSize="13" fontWeight="600">
                  Петроградская сторона
                </text>
                <text x={nev(0.34, -124).x} y={nev(0.34, -124).y} fill="#c7d4ea" fontSize="12" transform={`rotate(26 ${nev(0.34, -124).x} ${nev(0.34, -124).y})`}>
                  Владимирский пр.
                </text>
                <text x="548" y="540" fill="#7ec8f2" fontSize="11.5" transform="rotate(75 548 540)">
                  кан. Грибоедова
                </text>
                <text x="650" y="535" fill="#7ec8f2" fontSize="13" fontStyle="italic" transform="rotate(-52 650 535)">
                  Фонтанка
                </text>
                <text x="545" y="478" fill="#7ec8f2" fontSize="12.5" fontStyle="italic" transform="rotate(-2 545 478)">
                  р. Мойка
                </text>
                <text x={nev(0.45, 12).x} y={nev(0.45, 12).y} fill="#ffe4bd" fontSize="11" transform={`rotate(27 ${nev(0.45, 12).x} ${nev(0.45, 12).y})`}>
                  Садовая ул.
                </text>
                <text x="760" y="508" fill="#c7d4ea" fontSize="11.5" transform="rotate(54 760 508)">
                  Литейный пр.
                </text>
              </>
            )}
          </g>
        )}

        {/* Metro lines */}
        {showMetro && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={line2Blue} stroke="#0b1a2e" strokeWidth={compact ? 10 : 8} opacity=".7" />
            <path d={line2Blue} stroke="#2b9df4" strokeWidth={compact ? 5.5 : 4} opacity=".92" />
            <path d={line1Red} stroke="#0b1a2e" strokeWidth={compact ? 10 : 8} opacity=".7" />
            <path d={line1Red} stroke="#ef3e5c" strokeWidth={compact ? 5.5 : 4} opacity=".92" />
            <path d={line3Green} stroke="#0b1a2e" strokeWidth={compact ? 10 : 8} opacity=".7" />
            <path d={line3Green} stroke="#25c26e" strokeWidth={compact ? 5.5 : 4} opacity=".92" />

            {/* Transfer link between Nevsky and Gostiny Dvor */}
            <path
              d={`M ${mNevskyBlue.x} ${mNevskyBlue.y} L ${mGostGreen.x} ${mGostGreen.y}`}
              stroke="#e2e8f0"
              strokeWidth="2"
              strokeDasharray="3 3"
            />

            {[
              { x: 405, y: 78, name: 'Горьковская', c: '#2b9df4', major: false },
              { x: mNevskyBlue.x, y: mNevskyBlue.y, name: 'Невский проспект', c: '#2b9df4', major: true },
              { x: mGostGreen.x, y: mGostGreen.y, name: 'Гостиный двор', c: '#25c26e', major: true },
              { x: 405, y: 664, name: 'Сенная площадь', c: '#2b9df4', major: false },
              { x: mVosstRed.x, y: mVosstRed.y, name: 'Площадь Восстания', c: '#ef3e5c', major: true },
              { x: mMayGreen.x, y: mMayGreen.y, name: 'Маяковская', c: '#25c26e', major: false },
              { x: mVladRed.x, y: mVladRed.y, name: 'Владимирская', c: '#ef3e5c', major: false },
              { x: 1020, y: 560, name: '', c: '#ef3e5c', major: false },
            ].map((s, i) =>
              s.name ? (
                <g key={i}>
                  <circle cx={s.x} cy={s.y} r={s.major ? 7.5 : 5.5} fill="#ffffff" stroke={s.c} strokeWidth="3" />
                  {(!compact || s.major) && (
                    <g transform={`translate(${s.x + 12}, ${s.y + 4})`}>
                      <rect x="-4" y="-13" width={s.name.length * 7.1 + 12} height="19" rx="5" fill="rgba(10,20,36,0.8)" />
                      <text x="2" y="1" fill="#eef6ff" fontSize="12.5" fontWeight="600" stroke="none">
                        {s.name}
                      </text>
                    </g>
                  )}
                </g>
              ) : null
            )}
          </g>
        )}

        {/* Active route */}
        {showRoute && (
          <g filter="url(#route-glow)">
            <path d={route.path} fill="none" stroke={route.color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity=".35" />
            <path
              d={route.path}
              fill="none"
              stroke={route.color}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="12 8"
              className="route-dash"
            />
            <circle cx={route.start.x} cy={route.start.y} r="8" fill="#0e1c30" stroke={route.color} strokeWidth="3.5" />
            <circle cx={route.end.x} cy={route.end.y} r="9" fill={route.color} stroke="#fff" strokeWidth="2.5" />
          </g>
        )}

        {/* Landmarks interactive pins */}
        {showLabels &&
          LANDMARKS.filter((lm) => (compact ? lm.major && (lm.id === 'hermitage' || lm.id === 'fortress') : true)).map(
            (lm) =>
              !compact && (
                <g
                  key={lm.id}
                  transform={`translate(${lm.x}, ${lm.y})`}
                  className={interactive ? 'cursor-pointer' : 'pointer-events-none'}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    if (!interactive) return;
                    e.stopPropagation();
                    setSelected(lm.id === selected ? null : lm.id);
                  }}
                >
                  {lm.id !== 'hermitage' && lm.id !== 'kazan' && lm.id !== 'gostiny' && lm.id !== 'fortress' && lm.id !== 'isaac' && (
                    <circle cx="0" cy="0" r="7" fill="#ffb86b" stroke="#1a2438" strokeWidth="2.5" />
                  )}
                  {!compact && (lm.major || lm.id === 'gostiny') && (
                    <g transform={`translate(${lm.id === 'hermitage' ? -40 : 0}, ${lm.id === 'hermitage' ? -36 : 26})`}>
                      <rect
                        x={-lm.short.length * 3.4}
                        y="-11"
                        width={lm.short.length * 6.8 + 4}
                        height="19"
                        rx="5"
                        fill="rgba(12,24,40,0.82)"
                      />
                      <text x={-lm.short.length * 3.3 + 2} y="3" fill="#ffedc9" fontSize="12" fontWeight="600">
                        {lm.short}
                      </text>
                    </g>
                  )}
                  {interactive && lm.id !== 'hermitage' && lm.id !== 'kazan' && lm.id !== 'gostiny' && lm.id !== 'fortress' && lm.id !== 'isaac' && (
                    <circle cx="0" cy="0" r="14" fill="transparent" />
                  )}
                  {interactive && (lm.id === 'hermitage' || lm.id === 'kazan' || lm.id === 'gostiny' || lm.id === 'fortress' || lm.id === 'isaac') && (
                    <rect x="-30" y="-24" width="60" height="48" rx="12" fill="transparent" stroke={selected === lm.id ? '#ffb86b' : 'none'} strokeWidth="2" />
                  )}
                </g>
              )
          )}

        {/* Compact mode landmark caption */}
        {compact && (
          <g pointerEvents="none">
            <g transform="translate(368 350)">
              <rect x="-48" y="-38" width="96" height="21" rx="6" fill="rgba(10,20,36,0.85)" />
              <text x="-40" y="-23" fill="#ffdfab" fontSize="13" fontWeight="600">
                Эрмитаж
              </text>
            </g>
          </g>
        )}
      </svg>

      {/* Interactive controls */}
      {interactive && (
        <>
          <div className="absolute right-3 top-3 flex flex-col gap-1.5 z-10">
            <button
              onClick={() => setZoom((z) => Math.min(3, +(z + 0.35).toFixed(2)))}
              className="w-9 h-9 rounded-xl glass-flyout flex items-center justify-center text-white/85 hover:text-white hover:bg-white/15 transition"
              title="Приблизить"
            >
              <ZoomIn size={17} />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.35).toFixed(2)))}
              className="w-9 h-9 rounded-xl glass-flyout flex items-center justify-center text-white/85 hover:text-white hover:bg-white/15 transition"
              title="Отдалить"
            >
              <ZoomOut size={17} />
            </button>
            <button
              onClick={() => {
                setZoom(1);
                setCenter({ x: 560, y: 470 });
              }}
              className="w-9 h-9 rounded-xl glass-flyout flex items-center justify-center text-white/85 hover:text-white hover:bg-white/15 transition"
              title="Сбросить вид"
            >
              <RotateCcw size={16} />
            </button>
          </div>

          {selectedLm && (
            <div className="absolute left-3 bottom-3 max-w-[330px] glass-flyout rounded-2xl p-4 z-10 animate-fade-scale select-text">
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold text-[14px] text-white leading-snug">{selectedLm.name}</div>
                <button
                  onClick={() => setSelected(null)}
                  className="text-white/50 hover:text-white text-xs px-1.5 rounded hover:bg-white/10"
                >
                  ✕
                </button>
              </div>
              <p className="text-[12px] text-slate-300/85 mt-1.5 leading-relaxed">{selectedLm.desc}</p>
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-white/6 border border-white/10 px-3 py-2">
                <span className="text-[12px] text-sky-200 truncate">СПб, {selectedLm.address}</span>
                <button
                  onClick={() => {
                    if (onCopyAddress) onCopyAddress(`Санкт-Петербург, ${selectedLm.address}`);
                    setCopiedAddr(true);
                    setTimeout(() => setCopiedAddr(false), 1600);
                  }}
                  className="flex items-center gap-1 text-[11px] font-medium text-amber-300 hover:text-amber-200 shrink-0 transition"
                >
                  {copiedAddr ? <Check size={13} /> : <Copy size={13} />}
                  {copiedAddr ? 'Готово' : 'Копировать'}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
