import React, { useState } from 'react';
import {
  Pin,
  Copy,
  Check,
  Trash2,
  Maximize2,
  Eye,
  EyeOff,
  ExternalLink,
  Footprints,
  MapPin,
  Star,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Monitor,
  Lock,
} from 'lucide-react';
import type { ClipItem } from '../types';
import { APP_META, AppIcon } from './AppIcon';
import { renderCodeLine } from '../utils/highlight';
import { cn } from '../utils/cn';
import { SpbMap } from './SpbMap';

export function formatRelTime(ts: number, nowTick = Date.now()): string {
  const diff = Math.max(0, Math.floor((nowTick - ts) / 1000));
  if (diff < 35) return 'только что';
  if (diff < 90) return 'минуту назад';
  const m = Math.floor(diff / 60);
  if (m < 60) return `${m} мин назад`;
  const h = Math.floor(m / 60);
  if (h < 4) return `${h} ч назад`;
  const d = new Date(ts);
  return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function fileBadgeStyle(ext: string): { bg: string; fg: string; label: string } {
  const e = ext.toUpperCase();
  if (e === 'PDF') return { bg: 'rgba(239,68,68,0.18)', fg: '#fca5a5', label: 'PDF' };
  if (e === 'FIG') return { bg: 'rgba(168,85,247,0.2)', fg: '#d8b4fe', label: 'FIG' };
  if (e === 'ZIP' || e === 'RAR') return { bg: 'rgba(245,158,11,0.2)', fg: '#fcd34d', label: e };
  if (e === 'PPT' || e === 'PPTX') return { bg: 'rgba(249,115,22,0.2)', fg: '#fdba74', label: 'PPT' };
  if (e === 'PNG' || e === 'JPG') return { bg: 'rgba(20,184,166,0.2)', fg: '#5eead4', label: e };
  if (e === 'DOC' || e === 'DOCX') return { bg: 'rgba(59,130,246,0.2)', fg: '#93c5fd', label: 'DOC' };
  return { bg: 'rgba(148,163,184,0.2)', fg: '#cbd5e1', label: e.slice(0, 4) };
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: 'text-sky-300 bg-sky-400/12 border-sky-400/25',
  CSS: 'text-cyan-300 bg-cyan-400/12 border-cyan-400/25',
  SQL: 'text-amber-300 bg-amber-400/12 border-amber-400/25',
  PowerShell: 'text-blue-300 bg-blue-400/12 border-blue-400/25',
  Python: 'text-yellow-300 bg-yellow-400/12 border-yellow-400/25',
  Rust: 'text-orange-300 bg-orange-400/12 border-orange-400/25',
  JSON: 'text-emerald-300 bg-emerald-400/12 border-emerald-400/25',
  Bash: 'text-lime-300 bg-lime-400/12 border-lime-400/25',
};

interface Props {
  item: ClipItem;
  compact: boolean;
  isRemoving: boolean;
  isFresh: boolean;
  delay: number;
  nowTick: number;
  onCopy: (item: ClipItem) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onPreview: (item: ClipItem) => void;
}

export const ClipCard: React.FC<Props> = ({
  item,
  compact,
  isRemoving,
  isFresh,
  delay,
  nowTick,
  onCopy,
  onTogglePin,
  onDelete,
  onPreview,
}) => {
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const meta = APP_META[item.app] || APP_META.clipboard;

  const triggerCopy = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    onCopy(item);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const lines = item.text ? item.text.split('\n') : [];
  const maxCodeLines = compact ? 4 : item.pinned ? 5 : 6;
  const fileCount = item.files?.length || 0;

  return (
    <article
      style={{ animationDelay: `${delay}s` }}
      className={cn(
        'glass-card group rounded-2xl animate-card-in relative',
        item.pinned && 'is-pinned',
        isRemoving && 'is-removing',
        isFresh && 'fresh-ring'
      )}
    >
      {/* Pinned amber ribbon accent */}
      {item.pinned && (
        <div className="absolute left-0 top-4 bottom-4 w-[3px] rounded-r-full bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600 shadow-[0_0_12px_rgba(251,191,36,0.65)] pointer-events-none" />
      )}

      <div className={`${compact ? 'p-2.5 pb-2' : 'p-3 pb-2.5'} ${item.pinned ? 'pl-3.5' : ''}`}>
        {/* Card top meta */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <AppIcon id={item.app} size={17} className="shrink-0 drop-shadow" />
            <span className="text-[11.5px] font-medium text-slate-200/85 truncate">{meta.name}</span>
            {item.pinned && (
              <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-400/15 text-amber-300 text-[9.5px] font-semibold tracking-wide uppercase shrink-0 border border-amber-400/20">
                Закреп.
              </span>
            )}
            {item.colorHex && (
              <span className="px-1.5 py-0.5 rounded-md bg-fuchsia-400/12 text-fuchsia-200 text-[10px] font-medium border border-fuchsia-300/20">
                Цвет
              </span>
            )}
          </div>
          <span className="text-[10.5px] text-slate-300/50 shrink-0 tabular-nums">
            {formatRelTime(item.createdAt, nowTick)}
          </span>
        </div>

        {/* Body — clicking copies */}
        <div
          onClick={() => triggerCopy()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter') triggerCopy();
          }}
          className="cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 rounded-lg"
          title="Нажмите, чтобы скопировать снова"
        >
          {/* TEXT */}
          {item.kind === 'text' && (
            <div>
              {item.colorHex ? (
                <div>
                  <div
                    className={`${compact ? 'h-10' : 'h-14'} rounded-xl relative overflow-hidden border border-white/15 shadow-inner mb-2`}
                    style={{
                      background: `linear-gradient(125deg, ${item.colorHex} 0%, ${item.colorHex} 60%, rgba(255,255,255,0.32) 100%)`,
                    }}
                  >
                    <span className="absolute right-2 bottom-1.5 px-2 py-0.5 rounded-md bg-black/45 backdrop-blur text-[11px] font-code font-semibold text-white tracking-wider">
                      {item.colorHex.toUpperCase()}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">{item.sizeLabel || 'HEX цвет'}</div>
                </div>
              ) : (
                <div
                  className={`text-[13px] leading-[1.52] text-slate-100/92 whitespace-pre-wrap break-words ${
                    compact ? 'line-clamp-2' : 'line-clamp-3'
                  }`}
                >
                  {item.sensitive && !revealed
                    ? item.text?.replace(/(?<=:\s*).{6,}$/gm, '••••••••••••••••')
                    : item.text}
                </div>
              )}

              {item.sensitive && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setRevealed((r) => !r);
                  }}
                  className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-amber-300/85 hover:text-amber-200 bg-amber-400/10 hover:bg-amber-400/20 px-2 py-0.5 rounded-lg transition"
                >
                  {revealed ? <EyeOff size={12} /> : <Eye size={12} />}
                  {revealed ? 'Скрыть' : 'Показать скрытый текст'}
                  <Lock size={10} className="opacity-70" />
                </button>
              )}

              {item.tags && item.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {item.tags.map((t) => (
                    <span
                      key={t}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-white/6 text-slate-300/70 border border-white/8"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CODE */}
          {item.kind === 'code' && (
            <div className="rounded-xl bg-[#091322]/85 border border-white/10 overflow-hidden shadow-inner">
              <div className="flex items-center justify-between px-2.5 py-1.5 bg-white/[0.035] border-b border-white/[0.07]">
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border font-code ${
                    LANG_COLORS[item.codeLang || ''] || 'text-sky-300 bg-sky-400/10 border-sky-400/20'
                  }`}
                >
                  {item.codeLang || 'Code'}
                </span>
                <span className="text-[10px] text-slate-400/80 font-code">{lines.length} стр.</span>
              </div>
              <div className="relative px-3 py-2 font-code text-[11.5px] leading-[1.62] text-slate-200 overflow-hidden">
                {lines.slice(0, maxCodeLines).map((ln, i) => (
                  <div key={i} className="whitespace-pre overflow-hidden max-w-full text-ellipsis">
                    {renderCodeLine(ln || ' ', item.codeLang || 'ts', i) || ' '}
                  </div>
                ))}
                {lines.length > maxCodeLines && (
                  <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#091322] to-transparent flex items-end justify-center pb-0.5">
                    <span className="text-[9.5px] text-sky-300/70 font-sans">
                      +{lines.length - maxCodeLines} стр. — нажмите ⤢ чтобы увидеть всё
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* LINK */}
          {item.kind === 'link' && (
            <div>
              {item.linkStyle === 'map' ? (
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="text-[12.5px] font-semibold text-white/95 leading-snug line-clamp-1">
                      {item.title}
                    </div>
                    <ExternalLink size={12} className="text-sky-300/80 shrink-0 mt-0.5" />
                  </div>
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      onPreview(item);
                    }}
                    className="relative h-[118px] rounded-xl overflow-hidden border border-sky-200/15 cursor-zoom-in group/map shadow-inner"
                    title="Открыть интерактивную карту"
                  >
                    <SpbMap compact showRoute routeId="vasily" showMetro={true} showLabels={true} />
                    {item.mapMeta && (
                      <div className="absolute left-2 bottom-2 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#0b1729]/88 backdrop-blur-md border border-amber-300/30 text-[10.5px] text-amber-200 shadow-lg">
                        <Footprints size={11} className="text-amber-300" />
                        <span className="font-semibold">{item.mapMeta.time.replace(' пешком', '')}</span>
                        <span className="text-white/60">·</span>
                        <span className="text-slate-200">{item.mapMeta.distance}</span>
                      </div>
                    )}
                    <div className="absolute right-1.5 top-1.5 w-6 h-6 rounded-lg bg-black/45 backdrop-blur flex items-center justify-center text-white/80 opacity-0 group-hover/map:opacity-100 transition">
                      <Maximize2 size={11} />
                    </div>
                  </div>
                  {item.mapMeta && (
                    <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-300/85 min-w-0">
                      <MapPin size={11} className="text-sky-300 shrink-0" />
                      <span className="truncate">{item.mapMeta.from}</span>
                      <span className="text-slate-500 shrink-0">→</span>
                      <span className="truncate font-medium text-slate-100/90">{item.mapMeta.to}</span>
                    </div>
                  )}
                </div>
              ) : item.linkStyle === 'repo' ? (
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-slate-900/80 border border-white/15 flex items-center justify-center shrink-0">
                      <AppIcon id="github" size={17} />
                    </div>
                    <div className="text-[12.5px] font-semibold text-sky-300 leading-snug line-clamp-2">
                      {item.title}
                    </div>
                  </div>
                  <p className={`mt-2 text-[12px] text-slate-300/80 leading-relaxed ${compact ? 'line-clamp-1' : 'line-clamp-2'}`}>
                    {item.text || item.url}
                  </p>
                  <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />
                      TypeScript
                    </span>
                    <span className="flex items-center gap-1 text-amber-300/90">
                      <Star size={11} className="fill-amber-300/70" /> {item.sizeLabel?.split('·')[0].replace('★', '').trim() || '4 820'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2.5 items-start">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500/25 to-indigo-500/25 border border-sky-300/25 flex items-center justify-center shrink-0">
                    {item.domain?.includes('youtube') ? (
                      <span className="w-5 h-3.5 rounded-[3px] bg-red-500 relative flex items-center justify-center">
                        <span className="border-l-[5px] border-l-white border-y-[3px] border-y-transparent ml-0.5" />
                      </span>
                    ) : (
                      <AppIcon id={item.app} size={20} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className={`text-[12.5px] font-medium text-slate-100 leading-snug ${compact ? 'line-clamp-1' : 'line-clamp-2'}`}>
                      {item.title || item.url || item.text}
                    </div>
                    <div className="mt-1 text-[11px] text-sky-300/80 font-code truncate">{item.domain || item.url}</div>
                    {!compact && item.sizeLabel && (
                      <div className="mt-1 text-[10.5px] text-slate-400/80 truncate">{item.sizeLabel}</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* IMAGE */}
          {item.kind === 'image' && (
            <div>
              {item.title && !compact && (
                <div className="text-[12px] font-medium text-slate-100/90 truncate mb-1.5 flex items-center gap-1.5">
                  {item.imageKind === 'photo' ? <ImageIcon size={12} className="text-amber-300 shrink-0" /> : <Monitor size={12} className="text-sky-300 shrink-0" />}
                  {item.title}
                </div>
              )}
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onPreview(item);
                }}
                className={`relative rounded-xl overflow-hidden border border-white/12 bg-[#0b1524] cursor-zoom-in group/img shadow-md ${
                  compact ? 'h-[104px]' : 'h-[136px]'
                }`}
              >
                <img
                  src={item.imageUrl}
                  alt={item.title || 'Изображение из буфера обмена'}
                  className="w-full h-full object-cover object-top group-hover/img:scale-[1.05] transition-transform duration-500 ease-out"
                  draggable={false}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20 opacity-70 group-hover/img:opacity-100 transition" />
                <div className="absolute left-2 top-2 flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/50 backdrop-blur-md border border-white/15 text-[10px] text-white/90 font-medium">
                  {item.imageKind === 'photo' ? 'Фото' : 'Снимок экрана'}
                </div>
                <div className="absolute right-2 top-2 w-7 h-7 rounded-lg bg-black/50 backdrop-blur-md border border-white/20 flex items-center justify-center text-white opacity-0 group-hover/img:opacity-100 transition transform group-hover/img:scale-100 scale-90">
                  <Maximize2 size={13} />
                </div>
                <div className="absolute left-2.5 bottom-2 right-2.5 flex items-center justify-end text-[10.5px] text-white/85">
                  <span className="shrink-0 px-1.5 py-0.5 rounded bg-black/45 backdrop-blur text-white/85 tabular-nums">
                    {item.sizeLabel || (item.width && item.height ? `${item.width} × ${item.height}` : '')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* FILES */}
          {item.kind === 'file' && (
            <div className="space-y-1.5">
              {item.files?.slice(0, compact ? 2 : 3).map((f) => {
                const st = fileBadgeStyle(f.ext);
                return (
                  <div
                    key={f.name}
                    className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl bg-black/20 border border-white/[0.06]"
                  >
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-bold tracking-tight shrink-0"
                      style={{ background: st.bg, color: st.fg }}
                    >
                      {st.label}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] text-slate-100/90 font-medium truncate">{f.name}</div>
                      <div className="text-[10.5px] text-slate-400">{f.size}</div>
                    </div>
                  </div>
                );
              })}
              {fileCount > (compact ? 2 : 3) && (
                <div className="text-[11px] text-sky-300/80 pl-1">+ ещё {fileCount - (compact ? 2 : 3)} файл(а)</div>
              )}
            </div>
          )}
        </div>

        {/* Footer with hover actions */}
        <div className="mt-2 pt-1.5 border-t border-white/[0.05] flex items-center justify-between gap-2 min-h-[32px]">
          <div className="text-[10.5px] text-slate-400/70 truncate flex items-center gap-1 min-w-0">
            {item.kind === 'file' ? (
              <FolderOpen size={11} className="shrink-0 text-amber-300/70" />
            ) : item.kind === 'code' ? (
              <FileText size={11} className="shrink-0 text-sky-300/70" />
            ) : null}
            <span className="truncate group-hover:hidden">{item.sourceTitle || meta.name}</span>
            <span className="hidden group-hover:inline text-sky-200/80 truncate">Нажмите на карточку — скопируется</span>
          </div>

          <div className="hover-actions flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => triggerCopy()}
              className={`flex items-center gap-1 h-7 px-2 rounded-lg text-[11px] font-medium transition ${
                copied
                  ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/30'
                  : 'bg-sky-400/15 text-sky-200 hover:bg-sky-400/30 border border-sky-300/20'
              }`}
              title="Скопировать в буфер обмена"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>{copied ? 'Готово' : 'Копировать'}</span>
            </button>
            <button
              onClick={() => onTogglePin(item.id)}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition ${
                item.pinned
                  ? 'text-amber-300 bg-amber-400/15 hover:bg-amber-400/25'
                  : 'text-slate-300 hover:text-white hover:bg-white/12'
              }`}
              title={item.pinned ? 'Открепить' : 'Закрепить в янтарной секции'}
            >
              <Pin size={13.5} fill={item.pinned ? 'currentColor' : 'none'} />
            </button>
            <button
              onClick={() => onPreview(item)}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/12 transition"
              title="Открыть предпросмотр"
            >
              <Maximize2 size={13} />
            </button>
            <button
              onClick={() => onDelete(item.id)}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300/85 hover:text-rose-300 hover:bg-rose-500/20 transition"
              title="Удалить из истории"
            >
              <Trash2 size={13.5} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
