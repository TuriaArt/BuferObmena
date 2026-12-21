import React, { useId } from 'react';
import type { SourceId } from '../types';

interface Props {
  id: SourceId | 'clipboard' | 'start' | 'search' | 'taskview' | 'settingsApp' | 'calc';
  size?: number;
  className?: string;
}

export const AppIcon: React.FC<Props> = ({ id, size = 20, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const g = (n: string) => `${uid}-${n}`;

  switch (id) {
    case 'vscode':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <defs>
            <linearGradient id={g('vsc')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#29b6f6" />
              <stop offset="1" stopColor="#0b7fd4" />
            </linearGradient>
          </defs>
          <path
            d="M17.8 2.2L8.6 10.5 4.2 7.2 2 8.3v7.4l2.2 1.1 4.4-3.3 9.2 8.3 3.2-1.5V3.7l-3.2-1.5zM17.8 7.3v9.4l-5.5-4.7 5.5-4.7z"
            fill={`url(#${g('vsc')})`}
          />
        </svg>
      );
    case 'edge':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <defs>
            <radialGradient id={g('eg')} cx="35%" cy="30%" r="75%">
              <stop offset="0" stopColor="#6ef3d6" />
              <stop offset="0.55" stopColor="#1598e8" />
              <stop offset="1" stopColor="#1252c4" />
            </radialGradient>
          </defs>
          <circle cx="12" cy="12" r="10" fill={`url(#${g('eg')})`} />
          <path
            d="M3.2 13.4c1.2-3.6 4.8-5.9 9.3-5.5 3.2.3 5.7 2.1 6.2 4.6.5 2.6-1.4 4.8-4.5 4.9-2.2.1-3.9-.9-4.4-2.4-.4-1.2.2-2.5 1.6-3-1.3-.3-3.2.4-4.6 2.2-1.4 1.8-1.1 4.3.9 5.5-3.5-.8-5.4-3.5-4.5-6.3z"
            fill="#1b6fd1"
            opacity=".65"
          />
          <path
            d="M21.5 9.4c-.8-3.7-4.4-6.6-9-6.5C7.5 3 3.4 6.2 2.8 10.8c1.6-3.2 4.9-4.9 8.7-4.9 4.5 0 7.7 2.6 7.7 6 0 3.1-2.6 5.4-6 5.4-2.3 0-4-.8-4.7-2 .7 2.6 3.6 5.7 7.3 5.4 3.6-.3 5.8-3.6 5.8-7.4 0-1.4-.1-2.7-.1-3.9z"
            fill="#2ee6c5"
            opacity=".85"
          />
        </svg>
      );
    case 'telegram':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <defs>
            <linearGradient id={g('tg')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#37bbfe" />
              <stop offset="1" stopColor="#229ed9" />
            </linearGradient>
          </defs>
          <circle cx="12" cy="12" r="10.5" fill={`url(#${g('tg')})`} />
          <path
            d="M17.4 6.9L5.8 11.4c-.7.3-.7.9 0 1.1l2.9.9 1.1 3.4c.2.6.6.7 1.1.2l1.8-1.8 3 2.2c.5.3 1 .1 1.1-.6l1.7-9.2c.2-.8-.2-1.2-.8-.9l-.3.2zm-9.8 6.5l7.2-4.5c.3-.2.6-.1.4.1l-5.8 5.4-.2 2.2-1.6-3.2z"
            fill="#fff"
          />
        </svg>
      );
    case 'snipping':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <defs>
            <linearGradient id={g('sn')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#2c3e58" />
              <stop offset="1" stopColor="#162235" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="20" height="20" rx="5" fill={`url(#${g('sn')})`} stroke="rgba(255,255,255,0.18)" />
          <circle cx="7.5" cy="15.5" r="2.6" fill="none" stroke="#fff" strokeWidth="1.7" />
          <circle cx="15.5" cy="17" r="2.2" fill="none" stroke="#fff" strokeWidth="1.7" />
          <path d="M9.2 13.7L17.2 5.2M13.7 15.2L8.2 6.2" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="12" cy="12" r="9" fill="none" stroke="#38bdf8" strokeWidth="1.1" strokeDasharray="2.4 2.4" opacity=".85" />
        </svg>
      );
    case 'figma':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <path d="M9 2h3v5.2H9A2.6 2.6 0 019 2z" fill="#f24e1e" />
          <path d="M12 2h3a2.6 2.6 0 110 5.2h-3V2z" fill="#ff7262" />
          <path d="M9 7.4h3v5.2H9a2.6 2.6 0 110-5.2z" fill="#a259ff" />
          <circle cx="15" cy="10" r="2.6" fill="#1abcfe" />
          <path d="M9 12.8h3V18a2.6 2.6 0 11-2.6-5.2z" fill="#0acf83" />
        </svg>
      );
    case 'terminal':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <rect x="2" y="3.5" width="20" height="17" rx="3" fill="#1e293b" stroke="rgba(255,255,255,0.2)" strokeWidth=".8" />
          <path d="M2 8h20V6.5A3 3 0 0019 3.5H5A3 3 0 002 6.5V8z" fill="#334155" />
          <circle cx="5.5" cy="5.75" r=".85" fill="#f87171" />
          <circle cx="8" cy="5.75" r=".85" fill="#fbbf24" />
          <path d="M6 11.5l3 2.5-3 2.5M11 16.5h5" stroke="#e2e8f0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'powershell':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <rect x="2" y="3" width="20" height="18" rx="3" fill="#1d5ea8" />
          <rect x="2" y="3" width="20" height="4" rx="3" fill="#3b82c4" />
          <text x="4.5" y="16.5" fill="#fff" fontSize="7.5" fontWeight="700" fontFamily="Consolas, monospace">PS</text>
          <path d="M12.5 12l3 2.2-3 2.2" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'notepad':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <rect x="4" y="2.5" width="16" height="19" rx="2.5" fill="#3b9cf0" />
          <rect x="5.5" y="4.5" width="13" height="15.5" rx="1.4" fill="#f4f8fc" />
          <rect x="4" y="2.5" width="16" height="3.2" rx="1.5" fill="#1976d2" />
          <path d="M8 10h8M8 13h8M8 16h5" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'explorer':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <defs>
            <linearGradient id={g('fol')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffd66b" />
              <stop offset="1" stopColor="#f5a623" />
            </linearGradient>
          </defs>
          <path d="M3 6.5A2.5 2.5 0 015.5 4H10l2 2.4h6.5A2.5 2.5 0 0121 8.9v8.6A2.5 2.5 0 0118.5 20h-13A2.5 2.5 0 013 17.5v-11z" fill="#e09216" />
          <rect x="3.6" y="7.6" width="16.8" height="11.4" rx="2" fill={`url(#${g('fol')})`} />
        </svg>
      );
    case 'word':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <rect x="7" y="3" width="14" height="18" rx="2" fill="#e8f1fc" />
          <path d="M10 7h8M10 10h8M14 13h4M14 16h4" stroke="#9dc3ef" strokeWidth="1.3" />
          <rect x="2" y="5.5" width="13" height="13" rx="2.2" fill="#1b62c4" />
          <text x="4.2" y="15.5" fill="#fff" fontSize="10" fontWeight="700" fontFamily="Segoe UI, sans-serif">W</text>
        </svg>
      );
    case 'chrome':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <circle cx="12" cy="12" r="10" fill="#fff" />
          <path d="M12 2A10 10 0 0120.66 7H12a5 5 0 00-4.33 2.5L3.5 4.13A10 10 0 0112 2z" fill="#ea4335" />
          <path d="M3.5 4.13L7.67 9.5A5 5 0 0012 17l-4.33 4.9A10 10 0 013.5 4.13z" fill="#34a853" />
          <path d="M20.66 7H12a5 5 0 014.83 6.3l-3.66 8.56A10 10 0 0020.66 7z" fill="#fbbc05" />
          <circle cx="12" cy="12" r="4.4" fill="#4285f4" stroke="#fff" strokeWidth="1.4" />
        </svg>
      );
    case 'maps':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <rect x="2" y="3" width="20" height="18" rx="4" fill="#e7eef5" />
          <path d="M2 15l6-4 5 3 9-6" stroke="#b7e0b5" strokeWidth="4" fill="none" />
          <path d="M2 9l8 3 12-5" stroke="#fff" strokeWidth="2.4" fill="none" />
          <path d="M12 5.5a4.2 4.2 0 00-4.2 4.2c0 3 4.2 8 4.2 8s4.2-5 4.2-8A4.2 4.2 0 0012 5.5z" fill="#ea4335" />
          <circle cx="12" cy="9.6" r="1.6" fill="#fff" />
        </svg>
      );
    case 'spotify':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <circle cx="12" cy="12" r="10.5" fill="#1ed760" />
          <path d="M6.5 9.3c4-1.2 8.1-.9 11.3.9M7.2 12.8c3.4-.9 6.7-.5 9.6 1M8 16c2.8-.7 5.3-.3 7.7.8" stroke="#0f2d1a" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'github':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <path
            fill="#f1f5f9"
            d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.35 1.12 2.92.85.09-.67.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.38 9.38 0 0112 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.27 10.27 0 0022 12.26C22 6.58 17.52 2 12 2z"
          />
        </svg>
      );
    case 'start':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <rect x="2.5" y="2.5" width="8.6" height="8.6" rx="1.4" fill="#29a4f4" />
          <rect x="12.9" y="2.5" width="8.6" height="8.6" rx="1.4" fill="#4cc2ff" />
          <rect x="2.5" y="12.9" width="8.6" height="8.6" rx="1.4" fill="#4cc2ff" />
          <rect x="12.9" y="12.9" width="8.6" height="8.6" rx="1.4" fill="#29a4f4" />
        </svg>
      );
    case 'search':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <circle cx="10.5" cy="10.5" r="6.5" fill="rgba(56,189,248,0.18)" stroke="#7dd3fc" strokeWidth="2.4" />
          <path d="M15.5 15.5L20.5 20.5" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'taskview':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
          <rect x="3" y="4" width="12" height="16" rx="2" fill="rgba(226,232,240,0.9)" />
          <rect x="10" y="6" width="11" height="12" rx="2" fill="rgba(56,189,248,0.75)" />
        </svg>
      );
    case 'clipboard':
    case 'user':
    default:
      return <GlassLogo size={size} className={className} />;
  }
};

export const GlassLogo: React.FC<{ size?: number; className?: string }> = ({ size = 32, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} fill="none">
      <defs>
        <linearGradient id={`bg1-${uid}`} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38bdf8" stopOpacity="0.9" />
          <stop offset="1" stopColor="#1d4ed8" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id={`bg2-${uid}`} x1="10" y1="6" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7dd3fc" stopOpacity="0.85" />
          <stop offset="1" stopColor="#38bdf8" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={`bg3-${uid}`} x1="12" y1="8" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffd29d" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <rect x="3" y="7" width="24" height="27" rx="7" transform="rotate(-10 3 7)" fill={`url(#bg1-${uid})`} fillOpacity="0.7" stroke="rgba(255,255,255,0.4)" />
      <rect x="9" y="5" width="24" height="28" rx="7" fill={`url(#bg2-${uid})`} fillOpacity="0.55" stroke="rgba(255,255,255,0.65)" strokeWidth="1.3" />
      <rect x="14" y="3" width="14" height="5" rx="2.5" fill="#e0f2fe" />
      <rect x="13.5" y="13.5" width="15" height="2.6" rx="1.3" fill="rgba(255,255,255,0.88)" />
      <rect x="13.5" y="19" width="11" height="2.6" rx="1.3" fill="rgba(255,255,255,0.7)" />
      <circle cx="29.5" cy="28.5" r="8.5" fill={`url(#bg3-${uid})`} stroke="#0f1e34" strokeWidth="1.8" />
      <path d="M29.5 24v6.5M26.8 28.5l2.7 2.7 2.7-2.7" stroke="#142238" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const APP_META: Record<SourceId | 'clipboard', { name: string; short?: string; color: string }> = {
  vscode: { name: 'VS Code', color: '#38bdf8' },
  edge: { name: 'Microsoft Edge', color: '#38bdf8' },
  telegram: { name: 'Telegram', color: '#37bbfe' },
  snipping: { name: 'Ножницы', color: '#a78bfa' },
  figma: { name: 'Figma', color: '#f472b6' },
  terminal: { name: 'Терминал', color: '#e2e8f0' },
  powershell: { name: 'PowerShell', color: '#60a5fa' },
  notepad: { name: 'Блокнот', color: '#60a5fa' },
  explorer: { name: 'Проводник', color: '#fbbf24' },
  word: { name: 'Word', color: '#3b82f6' },
  chrome: { name: 'Chrome', color: '#34a853' },
  maps: { name: 'Яндекс Карты', color: '#ef4444' },
  spotify: { name: 'Spotify', color: '#1ed760' },
  github: { name: 'GitHub', color: '#f1f5f9' },
  clipboard: { name: 'Системный буфер', color: '#38bdf8' },
  user: { name: 'Буфер обмена', color: '#38bdf8' },
};
