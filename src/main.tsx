import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { forceUpdateAndReloadApp } from './utils/pushNotifications';

// Clean temporary cache-bust query parameter after a forced reload
if (typeof window !== 'undefined' && window.location.search.includes('_refresh=')) {
  try {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('_refresh');
    window.history.replaceState({}, '', cleanUrl.toString());
  } catch {
    // Ignore history errors
  }
}

// Recover automatically if a stale cached shell tries to import an older chunk
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', () => {
    try {
      const lastRecovery = Number(
        window.sessionStorage.getItem('motomandados_preload_recover') || '0'
      );
      if (Date.now() - lastRecovery > 30_000) {
        window.sessionStorage.setItem(
          'motomandados_preload_recover',
          String(Date.now())
        );
        void forceUpdateAndReloadApp();
      }
    } catch {
      window.location.reload();
    }
  });
}

// Tier 1 Google Maps Platform Client-Side Quota Defense (Demo/GHP Key)
(window as unknown as Record<string, unknown>).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
