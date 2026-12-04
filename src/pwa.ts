/**
 * Web-app (PWA) plumbing for the browser version only: offline service worker with an update
 * prompt, the Android/desktop install prompt, and asking the browser to keep saved games.
 */
import { Capacitor } from '@capacitor/core';
import { useSyncExternalStore } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PwaState {
  /** A new version is downloaded and waiting. */
  needRefresh: boolean;
  /** The app has just been cached and now works offline. */
  offlineReady: boolean;
  /** The browser offers its own install prompt (Chrome, Edge, Samsung Internet). */
  canPrompt: boolean;
  /** Running as an installed app. */
  standalone: boolean;
}

let snapshot: PwaState = { needRefresh: false, offlineReady: false, canPrompt: false, standalone: false };
let installEvent: BeforeInstallPromptEvent | null = null;
let updateSW: ((reload?: boolean) => Promise<void>) | null = null;
const listeners = new Set<() => void>();

function set(patch: Partial<PwaState>) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** iPhone, iPod or iPad (iPadOS reports itself as a Mac with touch). */
export const isIos = () =>
  /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function startPwa(): void {
  if (Capacitor.isNativePlatform()) return;
  set({ standalone: isStandalone() });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // show our own Arabic banner instead of the browser's mini bar
    installEvent = e as BeforeInstallPromptEvent;
    set({ canPrompt: true });
  });
  window.addEventListener('appinstalled', () => {
    installEvent = null;
    set({ canPrompt: false });
  });
  window
    .matchMedia?.('(display-mode: standalone)')
    .addEventListener?.('change', () => set({ standalone: isStandalone() }));

  if (import.meta.env.PROD) {
    import('virtual:pwa-register').then(({ registerSW }) => {
      updateSW = registerSW({
        immediate: true,
        onNeedRefresh: () => set({ needRefresh: true }),
        onOfflineReady: () => set({ offlineReady: true }),
      });
    });
  }

  // ask the browser not to clear saved games and history when space runs low
  navigator.storage?.persist?.().catch(() => undefined);
}

export async function promptInstall(): Promise<void> {
  const e = installEvent;
  if (!e) return;
  await e.prompt();
  await e.userChoice.catch(() => undefined);
  installEvent = null;
  set({ canPrompt: false });
}

export function applyUpdate(): void {
  if (updateSW) updateSW(true);
  else window.location.reload();
}
export const dismissUpdate = () => set({ needRefresh: false });
export const dismissOfflineReady = () => set({ offlineReady: false });

export function usePwa(): PwaState {
  return useSyncExternalStore(subscribe, () => snapshot);
}
