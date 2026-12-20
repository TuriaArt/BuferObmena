import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// Inject unprefixed backdrop-filter rules directly so bundler minifiers
// (LightningCSS prefix rewriting) never strip standard backdrop-filter.
const glassStyle = document.createElement('style');
glassStyle.id = 'acrylic-runtime-styles';
glassStyle.textContent = `
  .glass-panel {
    backdrop-filter: blur(var(--glass-blur, 36px)) saturate(185%);
    -webkit-backdrop-filter: blur(var(--glass-blur, 36px)) saturate(185%);
  }
  .glass-window {
    backdrop-filter: blur(40px) saturate(175%);
    -webkit-backdrop-filter: blur(40px) saturate(175%);
  }
  .glass-flyout {
    backdrop-filter: blur(32px) saturate(170%);
    -webkit-backdrop-filter: blur(32px) saturate(170%);
  }
  .backdrop-blur-2xl {
    backdrop-filter: blur(28px) saturate(165%);
    -webkit-backdrop-filter: blur(28px) saturate(165%);
  }
  .backdrop-blur-md {
    backdrop-filter: blur(12px) saturate(150%);
    -webkit-backdrop-filter: blur(12px) saturate(150%);
  }
  .backdrop-blur-sm {
    backdrop-filter: blur(6px) saturate(140%);
    -webkit-backdrop-filter: blur(6px) saturate(140%);
  }
`;
document.head.appendChild(glassStyle);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
