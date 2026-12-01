// PWA plumbing: registers the service worker and tells the UI when an update or an install is available.
// The service worker only runs in the production build, so `npm run dev` never serves stale files.
let waiting = null;
let installEvent = null;
let refreshing = false;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn({ updateReady: !!waiting, canInstall: !!installEvent }));

export const subscribe = (fn) => { listeners.add(fn); fn({ updateReady: !!waiting, canInstall: !!installEvent }); return () => listeners.delete(fn); };

export function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}
export function isIosSafari() {
  const ua = window.navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) && /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
}

export function applyUpdate() {
  if (!waiting) return;
  refreshing = true; // only reload when the customer asked for the update, never on the first install
  waiting.postMessage({ type: 'SKIP_WAITING' });
}

export async function promptInstall() {
  if (!installEvent) return 'unavailable';
  installEvent.prompt();
  const { outcome } = await installEvent.userChoice;
  installEvent = null;
  emit();
  return outcome; // 'accepted' or 'dismissed'
}

export function registerServiceWorker() {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; emit(); });
  window.addEventListener('appinstalled', () => { installEvent = null; emit(); });

  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (refreshing) window.location.reload(); });

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
      const watch = (worker) => worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) { waiting = worker; emit(); }
      });
      if (reg.waiting && navigator.serviceWorker.controller) { waiting = reg.waiting; emit(); }
      reg.addEventListener('updatefound', () => reg.installing && watch(reg.installing));
      // Look for a new version when the app comes back to the foreground, and once an hour while it stays open.
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    } catch (e) {
      console.warn('Service worker not registered:', e && e.message);
    }
  });
}