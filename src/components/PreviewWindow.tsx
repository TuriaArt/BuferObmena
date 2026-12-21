import React, { useState } from 'react';
import {
  Copy,
  Check,
  Pin,
  Trash2,
  Download,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Maximize2,
  ExternalLink,
  Lock,
  Eye,
  EyeOff,
  WrapText,
  Footprints,
  MapPin,
  Clock,
  Layers,
  Pencil,
} from 'lucide-react';
import type { ClipItem } from '../types';
import { APP_META, AppIcon } from './AppIcon';
import { DraggableWindow } from './DraggableWindow';
import { renderCodeLine } from '../utils/highlight';
import { MAP_ROUTE_DATA, SpbMap } from './SpbMap';
import { copyImageOS, downloadDataUrl, editImageOS } from '../utils/clipboard';

interface Props {
  item: ClipItem;
  onClose: () => void;
  onCopy: (item: ClipItem) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onCopyText: (text: string, title?: string) => void;
  onNotify: (title: string, message?: string) => void;
  imageEditor: string;
}

export const PreviewWindow: React.FC<Props> = ({
  item,
  onClose,
  onCopy,
  onTogglePin,
  onDelete,
  onCopyText,
  onNotify,
  imageEditor,
}) => {
  const [copied, setCopied] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [fontSize, setFontSize] = useState(13.5);
  const [wrap, setWrap] = useState(true);
  const [revealed, setRevealed] = useState(!item.sensitive);
  const [showMetro, setShowMetro] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showRoute, setShowRoute] = useState(true);
  const [routeId, setRouteId] = useState('hermitage');
  const panRef = React.useRef<{ sx: number; sy: number; px: number; py: number } | null>(null);

  const meta = APP_META[item.app] || APP_META.clipboard;
  const isMap = item.kind === 'link' && item.linkStyle === 'map';

  const getCopyString = () => {
    if (isMap) {
      const r = MAP_ROUTE_DATA.find((rt) => rt.id === routeId) || MAP_ROUTE_DATA[0];
      return `Маршрут пешком по Санкт-Петербургу (${r.name}): ${r.startLabel} → ${r.endLabel}. Дистанция ${r.distance}, время ~${r.time}. ${item.url || ''}`;
    }
    return item.text || item.url || item.title || '';
  };

  const kindLabel =
    item.kind === 'image'
      ? item.imageKind === 'photo'
        ? 'Фотография'
        : 'Снимок экрана'
      : item.kind === 'code'
        ? `Код · ${item.codeLang || 'текст'}`
        : item.kind === 'link'
          ? isMap
            ? 'Маршрут на карте'
            : 'Ссылка'
          : item.kind === 'file'
            ? 'Файлы'
            : 'Текст';

  const fullDate = new Date(item.createdAt).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const handleCopyImage = async () => {
    if (!item.imageUrl) return;
    const ok = await copyImageOS(item.imageUrl);
    if (ok) {
      onNotify('Изображение скопировано', 'Можно вставить в любую программу через Ctrl+V');
    } else {
      onNotify('Скопировать картинку не удалось', 'Браузер ограничил доступ к буферу изображений — используйте «Скачать PNG»');
    }
  };

  const handleEditImage = async () => {
    if (!item.imageUrl) return;
    const ok = await editImageOS(item.imageUrl, imageEditor, `steklo-${item.id}.png`);
    if (!ok) {
      onNotify('Не удалось открыть редактор', `Проверьте путь к программе: ${imageEditor || 'mspaint'}`);
    }
  };

  const routeInfo = MAP_ROUTE_DATA.find((r) => r.id === routeId) || MAP_ROUTE_DATA[0];

  return (
    <DraggableWindow
      title={item.title || (item.kind === 'text' ? 'Текст из буфера' : kindLabel)}
      subtitle={meta.name}
      icon={<AppIcon id={item.app} size={20} />}
      onClose={onClose}
      initialX={Math.max(24, (window.innerWidth - (isMap ? 860 : 780)) / 2 - 95)}
      initialY={Math.max(24, (window.innerHeight - 640) / 2 - 10)}
      width={isMap ? 860 : item.kind === 'image' ? 840 : 760}
      height={isMap ? 690 : 640}
      noPadding={false}
      zIndex={62}
      footer={
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap">
            <span>Источник: <b className="text-slate-200 font-medium">{meta.name}</b></span>
            <span className="text-white/20">•</span>
            <span>{fullDate}</span>
          </div>
          <div className="flex items-center gap-2">
            {item.kind === 'link' && item.url && (
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => {
                  if (isMap) e.preventDefault();
                  if (isMap) {
                    setZoom(1);
                    onNotify('Карта уже открыта интерактивно', 'Масштабируйте и выбирайте точки на карте');
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-medium bg-white/8 hover:bg-white/15 text-slate-100 transition border border-white/10 ${isMap ? 'hidden' : ''}`}
              >
                <ExternalLink size={14} /> Открыть сайт
              </a>
            )}
            {item.kind === 'image' && (
              <button
                onClick={() => downloadDataUrl(item.imageUrl!, `steklo-${item.id.slice(0, 6)}.png`)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-medium bg-white/8 hover:bg-white/15 text-slate-100 transition border border-white/10"
              >
                <Download size={14} /> Скачать
              </button>
            )}
            <button
              onClick={() => onTogglePin(item.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-medium transition border ${
                item.pinned
                  ? 'bg-amber-400/18 text-amber-200 border-amber-400/35'
                  : 'bg-white/8 hover:bg-amber-400/15 hover:text-amber-200 text-slate-100 border-white/10'
              }`}
            >
              <Pin size={14} fill={item.pinned ? 'currentColor' : 'none'} />
              {item.pinned ? 'Открепить' : 'Закрепить'}
            </button>
            <button
              onClick={() => {
                onDelete(item.id);
                onClose();
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-medium bg-rose-500/12 hover:bg-rose-500/25 text-rose-200 transition border border-rose-400/20"
            >
              <Trash2 size={14} />
            </button>
            <button
              onClick={() => {
                if (isMap || item.kind === 'file') onCopyText(getCopyString(), kindLabel);
                else onCopy(item);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[12.5px] font-semibold transition shadow-lg ${
                copied
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-[var(--accent)] hover:brightness-110 text-slate-950 shadow-[0_6px_24px_-6px_rgba(56,189,248,0.6)]'
              }`}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Скопировано в буфер' : 'Скопировать'}
            </button>
          </div>
        </div>
      }
    >
      {/* Type meta strip */}
      <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-sky-400/12 text-sky-200 text-[11px] font-semibold border border-sky-400/20">
            {kindLabel}
          </span>
          <span className="text-[11.5px] text-slate-400 truncate max-w-[380px]">{item.sourceTitle}</span>
        </div>
        {item.sensitive && (
          <span className="flex items-center gap-1.5 text-[11px] text-amber-300 bg-amber-400/10 px-2 py-1 rounded-lg border border-amber-400/20">
            <Lock size={11} /> Скрытый тип данных
          </span>
        )}
      </div>

      {/* IMAGE VIEWER */}
      {item.kind === 'image' && item.imageUrl && (
        <div>
          <div className="flex items-center justify-between mb-2.5 bg-white/[0.04] border border-white/10 rounded-xl px-2.5 py-1.5 flex-wrap gap-2">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.25).toFixed(2)))}
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-200"
                title="Уменьшить"
              >
                <ZoomOut size={15} />
              </button>
              <span className="w-14 text-center text-[12px] font-code text-sky-200">{Math.round(zoom * 100)}%</span>
              <button
                onClick={() => setZoom((z) => Math.min(4, +(z + 0.25).toFixed(2)))}
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-200"
                title="Увеличить"
              >
                <ZoomIn size={15} />
              </button>
              <button
                onClick={() => {
                  setZoom(1);
                  setRot(0);
                  setPan({ x: 0, y: 0 });
                }}
                className="px-2 h-8 rounded-lg hover:bg-white/10 text-[11.5px] text-slate-300 flex items-center gap-1"
                title="По размеру окна"
              >
                <Maximize2 size={13} /> Вписать
              </button>
              <button
                onClick={() => setRot((r) => (r + 90) % 360)}
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-200"
                title="Повернуть на 90°"
              >
                <RotateCw size={14} />
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleEditImage}
                className="flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-white/8 hover:bg-white/16 text-slate-200 text-[11.5px] font-medium transition"
                title={`Открыть в редакторе (${imageEditor || 'mspaint'})`}
              >
                <Pencil size={13} /> Редактировать
              </button>
              <button
                onClick={handleCopyImage}
                className="flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-sky-400/15 hover:bg-sky-400/25 text-sky-200 text-[11.5px] font-medium transition"
              >
                <Copy size={13} /> Скопировать изображение
              </button>
            </div>
          </div>
          <div
            className="h-[395px] rounded-2xl overflow-hidden border border-white/10 bg-[#091321] relative flex items-center justify-center cursor-grab active:cursor-grabbing"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
              backgroundPosition: '0 0, 10px 10px',
            }}
            onPointerDown={(e) => {
              panRef.current = { sx: e.clientX, sy: e.clientY, px: pan.x, py: pan.y };
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!panRef.current) return;
              setPan({
                x: Math.max(-600, Math.min(600, panRef.current.px + (e.clientX - panRef.current.sx))),
                y: Math.max(-500, Math.min(500, panRef.current.py + (e.clientY - panRef.current.sy))),
              });
            }}
            onPointerUp={() => {
              panRef.current = null;
            }}
          >
            <img
              src={item.imageUrl}
              alt={item.title}
              draggable={false}
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom}) rotate(${rot}deg)`,
                maxWidth: '88%',
                maxHeight: '90%',
              }}
              className="object-contain select-none transition-transform duration-150 ease-out shadow-[0_20px_50px_rgba(0,0,0,0.55)] rounded-lg"
            />
            <div className="absolute bottom-2 right-2.5 text-[10.5px] text-white/50 bg-black/40 px-2 py-0.5 rounded-md backdrop-blur">
              {item.sizeLabel || `${item.width} × ${item.height}`}
            </div>
          </div>
        </div>
      )}

      {/* MAP INTERACTIVE */}
      {isMap && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex flex-wrap gap-1.5">
              {MAP_ROUTE_DATA.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setRouteId(r.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-medium transition border ${
                    routeId === r.id
                      ? 'bg-white/18 text-white border-white/30 shadow-inner'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10 border-white/8'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full" style={{ background: r.color }} />
                  {r.name}
                  <span className="text-white/50 text-[10.5px]">· {r.time}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              {[
                { label: 'Метро', on: showMetro, set: setShowMetro },
                { label: 'Подписи', on: showLabels, set: setShowLabels },
                { label: 'Маршрут', on: showRoute, set: setShowRoute },
              ].map((t) => (
                <button
                  key={t.label}
                  onClick={() => t.set(!t.on)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition border ${
                    t.on
                      ? 'bg-sky-400/18 text-sky-100 border-sky-300/35'
                      : 'bg-white/4 text-slate-400 border-white/8'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[390px] rounded-2xl overflow-hidden border border-white/15 shadow-2xl relative">
            <SpbMap
              interactive
              showMetro={showMetro}
              showLabels={showLabels}
              showRoute={showRoute}
              routeId={routeId}
              onCopyAddress={(addr) => onCopyText(addr, 'Адрес из Яндекс Карт')}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-3 flex-wrap bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2">
            <div className="flex items-center gap-3 text-[12px] text-slate-200 min-w-0">
              <span className="flex items-center gap-1 truncate">
                <MapPin size={13} className="text-emerald-400 shrink-0" />
                {routeInfo.startLabel}
              </span>
              <span className="text-white/30">→</span>
              <span className="flex items-center gap-1 truncate font-medium">
                <MapPin size={13} className="text-amber-400 shrink-0" />
                {routeInfo.endLabel}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11.5px] text-slate-300 shrink-0">
              <span className="flex items-center gap-1">
                <Clock size={12} className="text-sky-300" /> {routeInfo.time}
              </span>
              <span className="flex items-center gap-1">
                <Footprints size={12} className="text-amber-300" /> {routeInfo.distance}
              </span>
              <button
                onClick={() =>
                  onCopyText(
                    `Пеший маршрут по Санкт-Петербургу: ${routeInfo.startLabel} → ${routeInfo.endLabel} (${routeInfo.distance}, ${routeInfo.time})`,
                    'Пеший маршрут'
                  )
                }
                className="flex items-center gap-1 text-sky-300 hover:text-sky-200 font-medium"
                title="Скопировать маршрут в буфер обмена"
              >
                <Layers size={12} /> Скопировать
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TEXT / CODE */}
      {(item.kind === 'text' || item.kind === 'code') && (
        <div>
          <div className="flex items-center justify-between mb-2.5 bg-white/[0.04] border border-white/10 rounded-xl px-2.5 py-1.5 flex-wrap gap-2">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setFontSize((s) => Math.max(11, s - 1))}
                className="w-8 h-8 rounded-lg hover:bg-white/10 text-sm font-semibold text-slate-200"
              >
                А−
              </button>
              <span className="w-10 text-center text-[12px] font-code text-sky-200">{fontSize}</span>
              <button
                onClick={() => setFontSize((s) => Math.min(22, s + 1))}
                className="w-8 h-8 rounded-lg hover:bg-white/10 text-sm font-semibold text-slate-200"
              >
                А+
              </button>
              <button
                onClick={() => setWrap((w) => !w)}
                className={`px-2.5 h-8 rounded-lg text-[11.5px] flex items-center gap-1.5 ${
                  wrap ? 'bg-sky-400/15 text-sky-200' : 'hover:bg-white/10 text-slate-300'
                }`}
              >
                <WrapText size={13} /> Перенос
              </button>
              {item.sensitive && (
                <button
                  onClick={() => setRevealed((r) => !r)}
                  className="px-2.5 h-8 rounded-lg text-[11.5px] flex items-center gap-1.5 bg-amber-400/12 text-amber-200 hover:bg-amber-400/20"
                >
                  {revealed ? <EyeOff size={13} /> : <Eye size={13} />}
                  {revealed ? 'Скрыть' : 'Показать'}
                </button>
              )}
            </div>
            <div className="text-[11px] text-slate-400 font-code pr-1">
              {item.kind === 'code' && `${(item.text || '').split('\n').length} стр. · `}
              {(item.text || '').length} симв.
            </div>
          </div>

          {item.colorHex && (
            <div className="mb-3 flex items-center gap-3">
              <div
                className="w-16 h-16 rounded-2xl border border-white/20 shadow-lg shrink-0"
                style={{ background: item.colorHex }}
              />
              <div>
                <div className="text-xl font-code font-semibold text-white">{item.colorHex.toUpperCase()}</div>
                <div className="text-xs text-slate-400">Цвет из Figma · копируется одним кликом</div>
              </div>
            </div>
          )}

          <div
            className="h-[350px] overflow-auto glass-scroll rounded-2xl bg-[#08111f]/90 border border-white/10 p-4"
            style={{ fontSize: `${fontSize}px` }}
          >
            {item.kind === 'code' ? (
              <pre className={`font-code leading-[1.68] text-slate-100 ${wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'}`}>
                {(revealed ? item.text || '' : (item.text || '').replace(/(?<=:\s*).{4,}$/gm, '••••••••••')).split('\n').map((ln, i) => (
                  <div key={i} className="flex gap-4">
                    <span className="select-none w-7 text-right text-slate-600 shrink-0">{i + 1}</span>
                    <span className={wrap ? 'break-all flex-1' : ''}>{renderCodeLine(ln || ' ', item.codeLang || 'ts', i)}</span>
                  </div>
                ))}
              </pre>
            ) : (
              <div
                className={`leading-[1.7] text-slate-100/95 ${wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre overflow-x-auto font-code'}`}
              >
                {revealed ? item.text : (item.text || '').replace(/(?<=:\s*).{4,}$/gm, '••••••••••••••••')}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SIMPLE LINK */}
      {item.kind === 'link' && !isMap && (
        <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-5">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-400/25 to-indigo-500/20 border border-sky-300/25 flex items-center justify-center shrink-0">
              <AppIcon id={item.app} size={30} />
            </div>
            <div className="min-w-0">
              <div className="text-[16px] font-semibold text-white leading-snug">{item.title}</div>
              <div className="text-[12.5px] text-sky-300 font-code mt-1.5 break-all">{item.url || item.domain}</div>
            </div>
          </div>
          {item.text && <p className="mt-4 text-[13.5px] text-slate-200/85 leading-relaxed">{item.text}</p>}
          <div className="mt-4 text-[11.5px] text-slate-400">{item.sizeLabel}</div>
        </div>
      )}

      {/* FILES */}
      {item.kind === 'file' && (
        <div className="space-y-2">
          {item.files?.map((f) => (
            <div key={f.name} className="flex items-center justify-between rounded-xl bg-white/[0.05] border border-white/10 px-3.5 py-3">
              <div>
                <div className="text-[13px] font-medium text-white">{f.name}</div>
                <div className="text-[11px] text-slate-400 font-mono mt-0.5">C:\Users\Alex\Desktop\Релиз 2.4\{f.name}</div>
              </div>
              <div className="text-[12px] text-slate-300 font-medium">{f.size}</div>
            </div>
          ))}
          <button
            onClick={() => onCopyText(item.text || '', 'Пути к файлам')}
            className="mt-1 flex items-center gap-2 text-[12px] text-sky-300 hover:text-sky-200"
          >
            <Copy size={13} /> Скопировать полные пути к файлам
          </button>
        </div>
      )}
    </DraggableWindow>
  );
};
