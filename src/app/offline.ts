import { useSyncExternalStore } from 'react';

interface State {
  /** The app is kept on this device and opens without a connection. */
  ready: boolean;
  /** A newer version is waiting. */
  update: boolean;
}

let state: State = { ready: false, update: false };
let waiting: ServiceWorker | null = null;
const listeners = new Set<() => void>();

function change(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

/** Keeps a copy of the app on the device. Call it once, after the first page has loaded. */
export async function keepOffline() {
  if (!('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.register('/sw.js');

    const check = () => {
      waiting = registration.waiting;
      // With nothing in control, this is the first visit and there is nothing to update.
      change({ ready: Boolean(registration.active), update: Boolean(waiting && navigator.serviceWorker.controller) });
    };
    const follow = (worker: ServiceWorker | null) => worker?.addEventListener('statechange', check);
    check();
    follow(registration.installing);
    registration.addEventListener('updatefound', () => follow(registration.installing));

    // An app on a home screen can stay open for days.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registration.update().catch(() => undefined);
    });
  } catch {
    // Private windows may refuse. The app then needs a connection, as any page does.
  }
}

/** Changes to the waiting version and opens the page again. */
export function updateNow() {
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
  waiting?.postMessage('update');
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useOffline = () => useSyncExternalStore(subscribe, () => state);
