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
  ignoreSensitiveApps: boolean;
  clearIncludesPinned: boolean;
  dockSide: 'right' | 'left';
  excludeSidebarFromSnip: boolean;
  alwaysOnTop: boolean;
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
  { name: 'Лазурь Windows', hex: '#38bdf8', rgb: '56, 189, 248' },
  { name: 'Янтарный закат', hex: '#ffb86b', rgb: '255, 184, 107' },
  { name: 'Изумруд', hex: '#34d399', rgb: '52, 211, 153' },
  { name: 'Фиалка', hex: '#a78bfa', rgb: '167, 139, 250' },
  { name: 'Коралл', hex: '#fb7185', rgb: '251, 113, 133' },
];
