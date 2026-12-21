export type ClipKind = 'text' | 'code' | 'link' | 'image' | 'file';

export type SourceId =
  | 'vscode'
  | 'edge'
  | 'telegram'
  | 'snipping'
  | 'figma'
  | 'terminal'
  | 'notepad'
  | 'explorer'
  | 'word'
  | 'chrome'
  | 'maps'
  | 'spotify'
  | 'powershell'
  | 'github'
  | 'user'
  | 'clipboard';

export interface FileEntry {
  name: string;
  size: string;
  ext: string;
}

export interface ClipItem {
  id: string;
  kind: ClipKind;
  text?: string;
  title?: string;
  codeLang?: string;
  url?: string;
  domain?: string;
  imageUrl?: string;
  imageKind?: 'screenshot' | 'photo' | 'map';
  width?: number;
  height?: number;
  sizeLabel?: string;
  files?: FileEntry[];
  app: SourceId;
  sourceTitle?: string;
  createdAt: number;
  pinned: boolean;
  sensitive?: boolean;
  linkStyle?: 'map' | 'repo' | 'article' | 'video';
  mapMeta?: { from: string; to: string; distance: string; time: string };
  tags?: string[];
  colorHex?: string;
}

export interface Settings {
  glassOpacity: number;
  blurStrength: number;
  accent: string;
  compactMode: boolean;
  maxHistory: number;
  liveStream: boolean;
  liveInterval: number;
  soundEnabled: boolean;
  volume: number;
  pasteCapture: boolean;
  imageEditor: string;
  ignoreSensitiveApps: boolean;
  clearIncludesPinned: boolean;
  dockSide: 'right' | 'left';
  excludeSidebarFromSnip: boolean;
  alwaysOnTop: boolean;
  hotkey: string;
  watchClipboard: boolean;
}

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  tone?: 'info' | 'success' | 'amber' | 'danger';
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

export const ACCENT_PRESETS: { name: string; hex: string; rgb: string }[] = [
  { name: 'Лазурь Windows', hex: '#00a6ff', rgb: '0, 166, 255' },
  { name: 'Янтарный закат', hex: '#ffa000', rgb: '255, 160, 0' },
  { name: 'Изумруд', hex: '#00d68f', rgb: '0, 214, 143' },
  { name: 'Фиалка', hex: '#8b5cf6', rgb: '139, 92, 246' },
  { name: 'Коралл', hex: '#ff4d6d', rgb: '255, 77, 109' },
];
