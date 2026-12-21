import React, { useEffect, useRef, useState } from 'react';
import { Minus, Square, X } from 'lucide-react';

interface Props {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  initialX: number;
  initialY: number;
  width: number;
  height?: number | string;
  zIndex?: number;
  onFocus?: () => void;
  footer?: React.ReactNode;
  noPadding?: boolean;
}

export const DraggableWindow: React.FC<Props> = ({
  title,
  subtitle,
  icon,
  onClose,
  children,
  initialX,
  initialY,
  width,
  height,
  zIndex = 50,
  onFocus,
  footer,
  noPadding = false,
}) => {
  const [pos, setPos] = useState(() => {
    const w = Math.min(width, window.innerWidth - 24);
    return {
      x: Math.max(12, Math.min(window.innerWidth - w - 12, initialX)),
      y: Math.max(10, Math.min(window.innerHeight - 110, initialY)),
    };
  });
  const [maximized, setMaximized] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [viewport, setViewport] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setPos((p) => ({
      x: Math.max(8, Math.min(viewport.w - Math.min(width, viewport.w - 16) - 8, p.x)),
      y: Math.max(8, Math.min(viewport.h - 90, p.y)),
    }));
  }, [width, viewport]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    onFocus?.();
    dragRef.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current || maximized) return;
    const nx = Math.max(-width + 160, Math.min(window.innerWidth - 140, e.clientX - dragRef.current.dx));
    const ny = Math.max(6, Math.min(window.innerHeight - 92, e.clientY - dragRef.current.dy));
    setPos({ x: nx, y: ny });
  };
  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const style: React.CSSProperties = maximized
    ? { left: 6, top: 6, width: 'calc(100vw - 12px)', height: 'calc(100vh - 12px)', zIndex, minWidth: 320 }
    : { left: pos.x, top: pos.y, width: Math.min(width, viewport.w - 20), height: minimized ? undefined : height, zIndex };

  return (
    <div
      style={style}
      onPointerDown={(e) => {
        onFocus?.();
        e.stopPropagation();
      }}
      className="fixed glass-window rounded-2xl overflow-hidden animate-fade-scale flex flex-col select-none pointer-events-auto"
    >
      {/* Title bar */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="h-11 min-h-[44px] px-3.5 flex items-center justify-between bg-white/[0.035] border-b border-white/[0.09] cursor-default shrink-0"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {icon}
          <span className="text-[12.5px] font-semibold text-slate-100 truncate">{title}</span>
          {subtitle && <span className="text-[11px] text-slate-400 truncate hidden md:inline">— {subtitle}</span>}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setMinimized((m) => !m)}
            className="w-8 h-7 rounded-md flex items-center justify-center text-slate-300 hover:bg-white/12 hover:text-white transition"
            title={minimized ? 'Развернуть' : 'Свернуть до заголовка'}
          >
            <Minus size={13} />
          </button>
          <button
            onClick={() => {
              setMinimized(false);
              setMaximized((m) => !m);
            }}
            className="w-8 h-7 rounded-md flex items-center justify-center text-slate-300 hover:bg-white/12 hover:text-white transition"
            title="Развернуть окно"
          >
            <Square size={11.5} />
          </button>
          <button
            onClick={onClose}
            className="w-8 h-7 rounded-md flex items-center justify-center text-slate-200 hover:bg-red-500/85 hover:text-white transition"
            title="Закрыть (Esc)"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          <div
            className={`flex-1 overflow-y-auto glass-scroll ${noPadding ? '' : 'p-4'} select-text win-selection`}
            onPointerDown={(e) => e.stopPropagation()}
          >
            {children}
          </div>
          {footer && (
            <div
              className="px-4 py-3 border-t border-white/[0.09] bg-white/[0.025] shrink-0"
              onPointerDown={(e) => e.stopPropagation()}
            >
              {footer}
            </div>
          )}
        </>
      )}
    </div>
  );
};
