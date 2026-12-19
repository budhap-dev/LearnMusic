import { useSyncExternalStore } from 'react';

// Settings live in localStorage, not IndexedDB, because index.html must read
// them before the first paint. Progress goes in IndexedDB.

const options = {
  theme: ['system', 'light', 'dark'],
  palette: ['sunset', 'neon', 'lounge', 'campfire', 'blossom'],
  motion: ['system', 'reduced'],
  instrument: ['guitar', 'piano'],
  guitarHand: ['right', 'left'],
} as const;

export type Theme = (typeof options.theme)[number];
export type Palette = (typeof options.palette)[number];
export type Motion = (typeof options.motion)[number];
export type Instrument = (typeof options.instrument)[number];
export type GuitarHand = (typeof options.guitarHand)[number];

export interface Preferences {
  theme: Theme;
  /** The theme: colours, shapes, icons and pictures. Works with light and dark. */
  palette: Palette;
  motion: Motion;
  instrument: Instrument;
  /** Left turns the guitar diagrams around. */
  guitarHand: GuitarHand;
}

// index.html uses the same key.
export const STORAGE_KEY = 'learnmusic:preferences';

function pick<T extends string>(allowed: readonly [T, ...T[]], value: unknown): T {
  return allowed.find((option) => option === value) ?? allowed[0];
}

/** Reads stored settings. Anything missing or unknown becomes the first option. */
export function parsePreferences(json: string | null): Preferences {
  let stored: Partial<Record<keyof Preferences, unknown>> = {};
  try {
    const value: unknown = JSON.parse(json ?? '{}');
    if (typeof value === 'object' && value !== null) stored = value;
  } catch {
    // Damaged settings are replaced by the defaults.
  }
  return {
    theme: pick(options.theme, stored.theme),
    palette: pick(options.palette, stored.palette),
    motion: pick(options.motion, stored.motion),
    instrument: pick(options.instrument, stored.instrument),
    guitarHand: pick(options.guitarHand, stored.guitarHand),
  };
}

function read(): Preferences {
  try {
    return parsePreferences(localStorage.getItem(STORAGE_KEY));
  } catch {
    return parsePreferences(null); // The browser blocks storage.
  }
}

let current = read();
const listeners = new Set<() => void>();

function update(next: Preferences) {
  current = next;
  listeners.forEach((listener) => listener());
}

// Keeps other open tabs in step.
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY || event.key === null) update(read());
});

export function setPreferences(change: Partial<Preferences>) {
  const next = { ...current, ...change };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // The browser blocks storage. The setting still applies until the page closes.
  }
  update(next);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, () => current);
}
