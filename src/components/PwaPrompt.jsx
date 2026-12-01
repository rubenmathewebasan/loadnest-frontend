import { useEffect, useState } from 'react';
import { subscribe, promptInstall, applyUpdate, isStandalone, isIosSafari } from '../pwa.js';

const DISMISS_KEY = 'loadnest.install.dismissed';
const DISMISS_DAYS = 14;

function recentlyDismissed() {
  try { const t = Number(localStorage.getItem(DISMISS_KEY)); return t && Date.now() - t < DISMISS_DAYS * 86400000; } catch { return false; }
}
function rememberDismiss() {
  try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* storage unavailable */ }
}

// Three small notices: offline, update ready, and "install the app".
export default function PwaPrompt() {
  const [state, setState] = useState({ updateReady: false, canInstall: false });
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [hidden, setHidden] = useState(true); // wait for the first render so we never flash a banner
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    setInstalled(isStandalone());
    setHidden(recentlyDismissed());
    const off = subscribe(setState);
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { off(); window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);

  const dismiss = () => { rememberDismiss(); setHidden(true); };
  const install = async () => { const outcome = await promptInstall(); if (outcome === 'dismissed') dismiss(); };

  const showInstall = !installed && !hidden && state.canInstall;
  const showIosHint = !installed && !hidden && !state.canInstall && isIosSafari();

  return (
    <>
      {!online && <div className="offline-bar" role="status">You are offline. Browsing and payments need a connection.</div>}
      {(state.updateReady || showInstall || showIosHint) && (
        <div className="pwa-bar" role="region" aria-label="App notices">
          {state.updateReady && (
            <div className="pwa-card">
              <span>A new version of LoadNest is ready.</span>
              <button className="btn btn-small" onClick={applyUpdate}>Refresh</button>
            </div>
          )}
          {showInstall && (
            <div className="pwa-card">
              <span>Install LoadNest for quick access to your orders and codes.</span>
              <span className="pwa-actions">
                <button className="btn btn-small" onClick={install}>Install app</button>
                <button className="btn btn-small btn-ghost" onClick={dismiss}>Not now</button>
              </span>
            </div>
          )}
          {showIosHint && (
            <div className="pwa-card">
              <span>To install: tap the Share button, then &quot;Add to Home Screen&quot;.</span>
              <button className="btn btn-small btn-ghost" onClick={dismiss}>Got it</button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
