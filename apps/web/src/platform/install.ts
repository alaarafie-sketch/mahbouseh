/** Putting the game on the home screen, and keeping it there for use without internet. */
interface InstallEvent extends Event {
  prompt: () => Promise<unknown>;
}

let offer: InstallEvent | null = null;
const listeners = new Set<() => void>();
const changeOffer = (event: InstallEvent | null) => {
  offer = event;
  for (const listener of listeners) listener();
};

/** Call once, as early as possible: the browser makes its offer only once. */
export function prepareInstall(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    changeOffer(event as InstallEvent);
  });
  window.addEventListener('appinstalled', () => changeOffer(null));
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    // After loading, so the first visit is not slowed down.
    window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
}

export type InstallWay =
  /** The browser can ask. */
  | 'button'
  /** iPhone and iPad: only the person can do it, from the share menu. */
  | 'share-menu'
  | null;

export function installWay(): InstallWay {
  if (offer) return 'button';
  const installed = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  const apple = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return apple && !installed ? 'share-menu' : null;
}
export function onInstallChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function install(): Promise<void> {
  const current = offer;
  // It can be used only once.
  changeOffer(null);
  await current?.prompt();
}
