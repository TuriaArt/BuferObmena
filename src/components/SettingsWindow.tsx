import React, { useState } from 'react';
import {
  Palette,
  ClipboardList,
  ShieldCheck,
  Keyboard,
  Download,
  FileText,
  RotateCcw,
  Trash2,
  Lock,
  Check,
} from 'lucide-react';
import type { Settings } from '../types';
import { ACCENT_PRESETS } from '../types';
import { GlassLogo } from './AppIcon';
import { DraggableWindow } from './DraggableWindow';

interface Props {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onResetDemo: () => void;
  onExportJSON: () => void;
  onExportTXT: () => void;
  onRequestClear: () => void;
  onClose: () => void;
  itemCount: number;
  pinnedCount: number;
  activeShortcut?: string;
  initialTab?: 'look' | 'behavior' | 'privacy' | 'keys';
}

const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: string; desc?: string }> = ({
  checked,
  onChange,
  label,
  desc,
}) => (
  <div
    onClick={() => onChange(!checked)}
    className="flex items-start justify-between gap-4 py-2.5 cursor-pointer group select-none"
  >
    <div>
      <div className="text-[12.5px] font-medium text-slate-100 group-hover:text-white">{label}</div>
      {desc && <div className="text-[11.5px] text-slate-400 mt-0.5 leading-relaxed">{desc}</div>}
    </div>
    <div
      className={`w-10 h-[22px] rounded-full p-0.5 transition-colors duration-200 shrink-0 mt-0.5 ${
        checked ? 'bg-[var(--accent)]' : 'bg-white/15 border border-white/15'
      }`}
    >
      <div
        className={`w-[18px] h-[18px] rounded-full bg-white shadow transition-transform duration-200 ${
          checked ? 'translate-x-[18px]' : 'translate-x-0'
        }`}
      />
    </div>
  </div>
);

export const SettingsWindow: React.FC<Props> = ({
  settings,
  onChange,
  onResetDemo,
  onExportJSON,
  onExportTXT,
  onRequestClear,
  onClose,
  itemCount,
  pinnedCount,
  activeShortcut = 'Alt+V',
  initialTab = 'look',
}) => {
  const [tab, setTab] = useState<'look' | 'behavior' | 'privacy' | 'keys'>(initialTab);
  const compactShell = typeof window !== 'undefined' && window.innerWidth < 520;

  const navItems = [
    { id: 'look' as const, label: 'Вид', icon: Palette },
    { id: 'behavior' as const, label: 'Буфер и поток', icon: ClipboardList },
    { id: 'privacy' as const, label: 'Данные', icon: ShieldCheck },
    { id: 'keys' as const, label: 'Клавиши', icon: Keyboard },
  ];

  return (
    <DraggableWindow
      title="Параметры «Буфер обмена»"
      subtitle="Буфер обмена"
      icon={<GlassLogo size={20} />}
      onClose={onClose}
      initialX={Math.max(6, (window.innerWidth - 840) / 2)}
      initialY={Math.max(6, (window.innerHeight - 600) / 2)}
      width={840}
      height={600}
      zIndex={64}
      noPadding
    >
      <div className="flex h-full min-h-[542px]">
        {/* Left nav: icon rail in the narrow overlay, full labels otherwise */}
        <div className={`${compactShell ? 'w-14 p-2' : 'w-[200px] p-3'} shrink-0 border-r border-white/10 bg-white/[0.025] space-y-1`}>
          {navItems.map((n) => {
            const Icon = n.icon;
            const active = tab === n.id;
            return (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                title={n.label}
                className={`w-full flex items-center ${compactShell ? 'justify-center px-0' : 'gap-2.5 px-3'} py-2.5 rounded-xl text-[12.5px] font-medium transition relative ${
                  active ? 'bg-white/14 text-white shadow-inner' : 'text-slate-300 hover:bg-white/8'
                }`}
              >
                {active && <span className="absolute left-1 top-2.5 bottom-2.5 w-[3px] rounded-full bg-[var(--accent)]" />}
                <Icon size={16} className={active ? 'text-[var(--accent)]' : 'text-slate-400'} />
                {!compactShell && n.label}
              </button>
            );
          })}
          {!compactShell && (
          <div className="pt-6 px-3">
            <div className="rounded-xl bg-gradient-to-br from-sky-400/12 to-amber-400/12 border border-white/10 p-3">
              <div className="text-[11px] font-semibold text-slate-100">Версия 0.1.0 · Windows 11</div>
              <p className="text-[10.5px] text-slate-300/75 mt-1 leading-relaxed">
                Узкая прозрачная панель поверх реального рабочего стола. История хранится локально на этом устройстве.
              </p>
            </div>
          </div>
          )}
        </div>

        {/* Content */}
        <div className={`flex-1 ${compactShell ? 'p-3' : 'p-5'} overflow-y-auto glass-scroll`}>
          {tab === 'look' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-[15px] font-semibold text-white">Материал «Стекло»</h3>
                <p className="text-[12px] text-slate-400 mt-0.5">Настройте размытие Acrylic, прозрачность и цветовой акцент.</p>
              </div>

              {/* Live preview */}
              <div className="relative h-[122px] rounded-2xl overflow-hidden border border-white/12 p-4 flex items-center">
                <div className="absolute inset-0 bg-gradient-to-r from-[#0b2342] via-[#1b3b63] to-[#3b2414]" />
                <div className="absolute right-12 top-2 w-24 h-24 rounded-full bg-amber-500/70 blur-2xl" />
                <div className="absolute left-1/3 -bottom-8 w-28 h-28 rounded-full bg-sky-400/60 blur-2xl" />
                <div
                  className="relative w-full max-w-[360px] rounded-xl border border-white/25 p-3 text-white shadow-2xl"
                  style={{
                    backdropFilter: `blur(${settings.blurStrength}px)`,
                    WebkitBackdropFilter: `blur(${settings.blurStrength}px)`,
                    background: `rgba(18, 34, 58, ${settings.glassOpacity})`,
                  }}
                >
                  <div className="flex items-center gap-2 text-[11px] text-sky-200">
                    <span className="w-2 h-2 rounded-full" style={{ background: settings.accent }} />
                    Предпросмотр стекла в реальном времени
                  </div>
                  <div className="mt-1.5 text-[13px] font-medium">Тёплый свет сквозь прохладный Acrylic ✨</div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[12.5px] mb-2">
                  <span className="text-slate-200 font-medium">Глубина размытия (Blur)</span>
                  <span className="text-sky-300 font-code">{settings.blurStrength} px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={64}
                  value={settings.blurStrength}
                  onChange={(e) => onChange({ blurStrength: +e.target.value })}
                  className="win-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-[12.5px] mb-2">
                  <span className="text-slate-200 font-medium">Плотность тонировки</span>
                  <span className="text-sky-300 font-code">{Math.round(settings.glassOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={0.9}
                  step={0.01}
                  value={settings.glassOpacity}
                  onChange={(e) => onChange({ glassOpacity: +e.target.value })}
                  className="win-slider w-full"
                />
              </div>

              <div>
                <div className="text-[12.5px] font-medium text-slate-200 mb-2.5">Акцентный цвет</div>
                <div className={`grid ${compactShell ? 'grid-cols-3' : 'grid-cols-5'} gap-2`}>
                  {ACCENT_PRESETS.map((p) => {
                    const active = settings.accent.toLowerCase() === p.hex.toLowerCase();
                    return (
                      <button
                        key={p.hex}
                        onClick={() => onChange({ accent: p.hex })}
                        className={`rounded-xl p-2 flex flex-col items-center gap-1.5 transition border ${
                          active ? 'bg-white/14 border-white/40' : 'bg-white/5 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center shadow"
                          style={{ background: p.hex }}
                        >
                          {active && <Check size={14} className="text-slate-900" strokeWidth={3} />}
                        </span>
                        <span className="text-[9.5px] text-slate-200 text-center leading-tight">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[12px] text-slate-300 mb-2">Плотность карточек</div>
                  <div className="flex bg-white/6 p-1 rounded-xl border border-white/10">
                    {[
                      { v: false, l: 'Уютно' },
                      { v: true, l: 'Компактно' },
                    ].map((o) => (
                      <button
                        key={o.l}
                        onClick={() => onChange({ compactMode: o.v })}
                        className={`flex-1 py-1.5 rounded-lg text-[11.5px] font-medium transition ${
                          settings.compactMode === o.v ? 'bg-white/18 text-white' : 'text-slate-400'
                        }`}
                      >
                        {o.l}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[12px] text-slate-300 mb-2">Крепление сайдбара</div>
                  <div className="flex bg-white/6 p-1 rounded-xl border border-white/10">
                    {[
                      { v: 'right' as const, l: 'Справа' },
                      { v: 'left' as const, l: 'Слева' },
                    ].map((o) => (
                      <button
                        key={o.v}
                        onClick={() => onChange({ dockSide: o.v })}
                        className={`flex-1 py-1.5 rounded-lg text-[11.5px] font-medium transition ${
                          settings.dockSide === o.v ? 'bg-white/18 text-white' : 'text-slate-400'
                        }`}
                      >
                        {o.l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <Toggle
                checked={settings.alwaysOnTop}
                onChange={(v) => onChange({ alwaysOnTop: v })}
                label="Поверх всех окон"
                desc="Нативный режим Tauri: меняет параметр окна через IPC. В браузере сохраняется только настройка."
              />

              <Toggle
                checked={settings.excludeSidebarFromSnip}
                onChange={(v) => onChange({ excludeSidebarFromSnip: v })}
                label="Скрывать панель перед снимком"
                desc="Перед выбором экрана панель «Буфер обмена» на время скрывается, чтобы не попасть в кадр."
              />

              <div>
                <div className="text-[12px] text-slate-300 mb-2">Редактор изображений (кнопка «Редактировать»)</div>
                <input
                  value={settings.imageEditor}
                  onChange={(e) => onChange({ imageEditor: e.target.value })}
                  placeholder="mspaint"
                  className="w-full bg-white/6 border border-white/10 rounded-xl px-3 py-2 text-[12px] text-white outline-none focus:border-sky-400/40"
                />
                <p className="text-[11px] text-slate-500 mt-1.5">Имя программы из PATH (mspaint) или полный путь к exe.</p>
              </div>
            </div>
          )}

          {tab === 'behavior' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-[15px] font-semibold text-white">Буфер обмена и живой поток</h3>
                <p className="text-[12px] text-slate-400 mt-0.5">Управляйте историей и взаимодействием с реальным компьютером.</p>
              </div>

              <div className="rounded-2xl bg-sky-400/8 border border-sky-300/20 p-4">
                <div className="text-[12.5px] font-semibold text-sky-100 mb-1">Реальный буфер вашего ПК</div>
                <p className="text-[11.5px] text-slate-300/85 leading-relaxed mb-3">
                  Любое копирование в Windows (Ctrl+C, PrtSc, ShareX, «Ножницы») автоматически попадает в историю
                  «Стекла», пока включён перехват ниже. Настройку можно выключить в любой момент.
                </p>
              </div>

              <Toggle
                checked={settings.watchClipboard}
                onChange={(v) => onChange({ watchClipboard: v })}
                label="Перехватывать буфер обмена в фоне"
                desc="Слежение за Ctrl+C и скриншотами в Windows. Выключите, если не хотите, чтобы копируемое попадало в историю."
              />

              <Toggle
                checked={settings.pasteCapture}
                onChange={(v) => onChange({ pasteCapture: v })}
                label="Ловить вставку Ctrl+V со своего ПК"
                desc="Скриншоты и текст, вставленные на страницу, автоматически сохраняются в карточки."
              />

              <div className="border-t border-white/10 my-1" />

              <Toggle
                checked={settings.liveStream}
                onChange={(v) => onChange({ liveStream: v })}
                label="Демо-поток (имитация)"
                desc="Имитация: панель периодически добавляет демо-записи, как будто что-то скопировано в Telegram, VS Code или Figma. Настоящий буфер читается только по Ctrl+V или кнопке «Вставить»."
              />
              {settings.liveStream && (
                <div className="flex items-center justify-between pl-1">
                  <span className="text-[12px] text-slate-300">Частота появления новых карточек</span>
                  <div className="flex gap-1.5">
                    {[8, 16, 28].map((sec) => (
                      <button
                        key={sec}
                        onClick={() => onChange({ liveInterval: sec })}
                        className={`px-3 py-1 rounded-lg text-[11.5px] font-medium transition ${
                          settings.liveInterval === sec ? 'bg-sky-400/25 text-sky-100 border border-sky-300/40' : 'bg-white/8 text-slate-300'
                        }`}
                      >
                        {sec} сек
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-white/10 my-1" />

              <div>
                <div className="text-[12px] text-slate-300 mb-2">Размер истории</div>
                <div className="flex bg-white/6 p-1 rounded-xl border border-white/10">
                  {[500, 1000, 2000, 5000].map((n) => (
                    <button
                      key={n}
                      onClick={() => onChange({ maxHistory: n })}
                      className={`flex-1 py-1.5 rounded-lg text-[12px] font-medium transition ${
                        settings.maxHistory === n ? 'bg-white/18 text-white' : 'text-slate-400'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <Toggle
                checked={settings.soundEnabled}
                onChange={(v) => onChange({ soundEnabled: v })}
                label="Хрустальные звуки при копировании"
                desc="Тонкий перезвон стекла при добавлении элемента и мягкий клик при закреплении."
              />
              {settings.soundEnabled && (
                <div>
                  <div className="flex justify-between text-[12px] mb-2 text-slate-300">
                    <span>Громкость эффектов</span>
                    <span className="font-code text-sky-300">{Math.round(settings.volume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={settings.volume}
                    onChange={(e) => onChange({ volume: +e.target.value })}
                    className="win-slider w-full"
                  />
                </div>
              )}
            </div>
          )}

          {tab === 'privacy' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-[15px] font-semibold text-white">Данные и приватность</h3>
                <p className="text-[12px] text-slate-400 mt-0.5">История хранится только локально — никакой отправки в облако.</p>
              </div>

              <Toggle
                checked={settings.ignoreSensitiveApps}
                onChange={(v) => onChange({ ignoreSensitiveApps: v })}
                label="Исключать менеджеры паролей из истории"
                desc="При копировании из защищённых приложений панель пропускает запись."
              />
              <div className="flex items-center gap-2 flex-wrap pl-1">
                {['KeePass', '1Password', 'Bitwarden'].map((p) => (
                  <span
                    key={p}
                    className="flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg bg-white/6 text-slate-400 border border-white/10"
                  >
                    <Lock size={11} /> {p}
                  </span>
                ))}
              </div>

              <Toggle
                checked={settings.clearIncludesPinned}
                onChange={(v) => onChange({ clearIncludesPinned: v })}
                label="Удалять закреплённые при полной очистке"
                desc="Если выключено — янтарная секция закреплённых останется нетронутой."
              />

              <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5">
                <div className="flex justify-between text-[12px] text-slate-200 font-medium">
                  <span>Локальная база истории</span>
                  <span>
                    {itemCount} из {settings.maxHistory} записей
                  </span>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-amber-400 rounded-full transition-all"
                    style={{ width: `${Math.min(100, (itemCount / settings.maxHistory) * 100)}%` }}
                  />
                </div>
                <div className="mt-1.5 text-[11px] text-slate-400">Закреплено навсегда: {pinnedCount} · Кэш сжатых скриншотов оптимизирован</div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={onExportJSON}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/8 hover:bg-white/14 text-slate-100 text-[12px] font-medium border border-white/12 transition"
                >
                  <Download size={15} className="text-sky-300" /> Экспорт в JSON
                </button>
                <button
                  onClick={onExportTXT}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/8 hover:bg-white/14 text-slate-100 text-[12px] font-medium border border-white/12 transition"
                >
                  <FileText size={15} className="text-amber-300" /> Экспорт в TXT
                </button>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  onClick={onResetDemo}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-sky-400/12 hover:bg-sky-400/20 text-sky-100 text-[12px] font-medium border border-sky-400/25 transition"
                >
                  <RotateCcw size={14} /> Восстановить демо
                </button>
                <button
                  onClick={() => {
                    onClose();
                    onRequestClear();
                  }}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-[12px] font-medium border border-rose-400/25 transition"
                >
                  <Trash2 size={14} /> Очистить историю
                </button>
              </div>
            </div>
          )}

          {tab === 'keys' && (
            <div className="space-y-3">
              <div>
                <h3 className="text-[15px] font-semibold text-white">Горячие клавиши</h3>
                <p className="text-[12px] text-slate-400 mt-0.5">
                  Активная глобальная комбинация Tauri: <b className="text-sky-200 font-code">{activeShortcut}</b>.
                  Она также показана в заголовке окна приложения.
                </p>
              </div>
              <div>
                <div className="text-[12px] text-slate-300 mb-2">Глобальная комбинация</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {['Ctrl+Shift+V', 'Ctrl+Alt+V', 'Alt+Shift+V', 'Alt+V'].map((k) => (
                    <button
                      key={k}
                      onClick={() => onChange({ hotkey: k })}
                      className={`py-2 rounded-lg text-[11.5px] font-code font-medium transition border ${
                        settings.hotkey === k
                          ? 'bg-sky-400/25 text-sky-100 border-sky-300/40'
                          : 'bg-white/8 text-slate-300 border-white/10 hover:bg-white/14'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>
              {[
                { keys: activeShortcut.split('+'), desc: 'Показать, скрыть или восстановить окно «Буфер обмена»' },
                { keys: ['PrtSc', 'Ctrl+Shift+S'], desc: 'Ножницы — сделать снимок области экрана' },
                { keys: ['Ctrl', 'V'], desc: 'Добавить реальный текст или скриншот со своего ПК' },
                { keys: ['Ctrl', 'K'], desc: 'Перейти к живому поиску в панели' },
                { keys: ['Esc'], desc: 'Закрыть верхнее окно, меню или отменить снимок' },
              ].map((r, i) => (
                <div key={i} className="flex items-center justify-between gap-4 py-2.5 border-b border-white/6 last:border-0">
                  <span className="text-[12.5px] text-slate-200">{r.desc}</span>
                  <div className="flex gap-1 shrink-0">
                    {r.keys.map((k) => (
                      <kbd
                        key={k}
                        className="px-2 py-1 rounded-md bg-white/10 border border-white/20 border-b-2 text-[11px] font-code text-white shadow"
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DraggableWindow>
  );
};
