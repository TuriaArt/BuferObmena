import React, { useEffect, useState } from 'react';
import { Crop, Monitor, X, Camera } from 'lucide-react';
import type { ScreenFrame } from '../utils/screenCapture';

interface Props {
  frame: ScreenFrame;
  onCancel: () => void;
  onCapture: (rect: { x: number; y: number; w: number; h: number }) => void;
}

/**
 * Frozen-screen selection, like Windows Snipping Tool: the captured frame is shown
 * full-screen and the user drags a rectangle over it. Coordinates are viewport based.
 */
export const SnippingOverlay: React.FC<Props> = ({ frame, onCancel, onCapture }) => {
  const [mode, setMode] = useState<'rect' | 'screen'>('rect');
  const [start, setStart] = useState<{ x: number; y: number } | null>(null);
  const [cur, setCur] = useState<{ x: number; y: number }>({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const [dragging, setDragging] = useState(false);

  const vw = window.innerWidth;
  const vh = window.innerHeight;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        onCapture({ x: 0, y: 0, w: vw, h: vh });
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onCancel, onCapture, vw, vh]);

  const liveRect =
    start && dragging
      ? {
          x: Math.min(start.x, cur.x),
          y: Math.min(start.y, cur.y),
          w: Math.abs(cur.x - start.x),
          h: Math.abs(cur.y - start.y),
        }
      : null;

  // Loupe: magnified piece of the frame around the cursor
  const zoom = 2.5;
  const loupe = 112;

  return (
    <div className="fixed inset-0 z-[95] overflow-hidden select-none">
      {/* Frozen real frame (or labelled demo frame) */}
      <img
        src={frame.url}
        alt="Снимок экрана для выделения"
        draggable={false}
        className="fixed inset-0 w-full h-full object-fill pointer-events-none"
      />
      {!liveRect && <div className="fixed inset-0 bg-[#050d1a]/35 pointer-events-none" />}

      {/* Interactive surface */}
      <div
        className="fixed inset-0 bottom-14 cursor-crosshair z-[1]"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          if (mode === 'screen') {
            onCapture({ x: 0, y: 0, w: vw, h: vh });
            return;
          }
          setStart({ x: e.clientX, y: e.clientY });
          setCur({ x: e.clientX, y: e.clientY });
          setDragging(true);
        }}
        onPointerMove={(e) => setCur({ x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          if (!dragging || !start) return;
          setDragging(false);
          const r = {
            x: Math.min(start.x, e.clientX),
            y: Math.min(start.y, e.clientY),
            w: Math.abs(e.clientX - start.x),
            h: Math.abs(e.clientY - start.y),
          };
          setStart(null);
          if (r.w > 14 && r.h > 14) onCapture(r);
        }}
      />

      {/* Selection box with outside dimming */}
      {liveRect && (
        <div
          className="fixed pointer-events-none z-[2] border-2 border-sky-400 rounded-[2px]"
          style={{
            left: liveRect.x,
            top: liveRect.y,
            width: liveRect.w,
            height: liveRect.h,
            boxShadow:
              '0 0 0 99999px rgba(4, 10, 22, 0.52), 0 0 24px rgba(56, 189, 248, 0.55), inset 0 0 0 1px rgba(255,255,255,0.75)',
          }}
        >
          <div className="absolute -top-8 left-0 px-2 py-0.5 rounded-md bg-sky-400 text-slate-950 font-code text-[11px] font-bold shadow-lg whitespace-nowrap">
            {Math.round(liveRect.w)} × {Math.round(liveRect.h)}
          </div>
        </div>
      )}

      {/* Magnifier loupe over the frozen frame */}
      {!dragging && (
        <div
          className="fixed pointer-events-none z-[3] rounded-full overflow-hidden border-[3px] border-white/80 shadow-[0_10px_30px_rgba(0,0,0,0.6)]"
          style={{
            width: loupe,
            height: loupe,
            left: cur.x - loupe / 2,
            top: cur.y - loupe - 26,
            backgroundImage: `url(${frame.url})`,
            backgroundRepeat: 'no-repeat',
            backgroundSize: `${vw * zoom}px ${vh * zoom}px`,
            backgroundPosition: `${-(cur.x * zoom - loupe / 2)}px ${-(cur.y * zoom - loupe / 2)}px`,
          }}
        >
          <div className="absolute left-1/2 top-3 bottom-3 w-px bg-sky-300/90" />
          <div className="absolute top-1/2 left-3 right-3 h-px bg-sky-300/90" />
          <div className="absolute bottom-0 inset-x-0 text-center text-[8.5px] font-code bg-black/60 text-sky-200 py-0.5">
            {cur.x}, {cur.y}
          </div>
        </div>
      )}

      {/* Top toolbar */}
      <div
        className="fixed top-4 left-1/2 -translate-x-1/2 z-[10] glass-window rounded-2xl px-4 py-2.5 flex items-center gap-2 shadow-2xl flex-wrap justify-center max-w-[95vw]"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-1.5 mr-1 text-slate-100">
          <Camera size={17} className="text-sky-300" />
          <span className="text-[13px] font-semibold">Ножницы</span>
        </div>
        <div className="w-px h-6 bg-white/15" />
        <button
          onClick={() => setMode('rect')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-medium transition ${
            mode === 'rect'
              ? 'bg-sky-400/25 text-sky-100 border border-sky-300/40'
              : 'bg-white/6 text-slate-200 hover:bg-white/12 border border-transparent'
          }`}
        >
          <Crop size={14} /> Прямоугольная область
        </button>
        <button
          onClick={() => setMode('screen')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-medium transition ${
            mode === 'screen'
              ? 'bg-sky-400/25 text-sky-100 border border-sky-300/40'
              : 'bg-white/6 text-slate-200 hover:bg-white/12 border border-transparent'
          }`}
        >
          <Monitor size={14} /> Весь кадр
        </button>
        {mode === 'screen' && (
          <button
            onClick={() => onCapture({ x: 0, y: 0, w: vw, h: vh })}
            className="px-3.5 py-1.5 rounded-xl bg-[var(--accent)] text-slate-950 font-semibold text-[12px] hover:brightness-110 transition"
          >
            Снимок
          </button>
        )}
        <button
          onClick={onCancel}
          className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-300 hover:bg-rose-500/80 hover:text-white transition"
          title="Отменить (Esc)"
        >
          <X size={16} />
        </button>
      </div>

      {/* Status: real frame vs demo fallback */}
      <div
        className={`fixed top-[72px] left-1/2 -translate-x-1/2 z-[10] pointer-events-none px-3 py-1.5 rounded-full backdrop-blur-md border text-[11.5px] shadow-xl whitespace-nowrap ${
          frame.demo
            ? 'bg-amber-500/25 border-amber-300/40 text-amber-100'
            : 'bg-emerald-500/20 border-emerald-300/35 text-emerald-100'
        }`}
      >
        {frame.note}
      </div>

      {/* Hint */}
      <div className="fixed bottom-[70px] left-1/2 -translate-x-1/2 z-[10] pointer-events-none px-4 py-2 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[12px] text-slate-100 shadow-xl whitespace-nowrap">
        {mode === 'screen'
          ? 'Кликните в любом месте, чтобы взять весь кадр'
          : 'Зажмите левую кнопку мыши и выделите область · Enter — весь кадр · Esc — отмена'}
      </div>
    </div>
  );
};
