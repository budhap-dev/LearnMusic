import { useSyncExternalStore } from 'react';
import { setSongsOpened } from './songsOpened.ts';

export interface Progress {
  /** A lesson id such as "guitar-1-01", or a stage check such as "guitar-1-check". */
  lessonId: string;
  completedAt: string;
}

interface State {
  /** False until saved progress has been read. */
  ready: boolean;
  done: ReadonlyMap<string, Progress>;
}

let state: State = { ready: false, done: new Map() };
const listeners = new Set<() => void>();

function update(items: Progress[]) {
  const done = new Map(state.done);
  for (const item of items) done.set(item.lessonId, item);
  state = { ready: true, done };
  listeners.forEach((listener) => listener());
}

// Dexie loads separately, so it does not hold up the first page.
let loading: Promise<void> | undefined;
export function loadProgress(): Promise<void> {
  loading ??= import('./db.ts')
    .then(async (db) => update(await db.readAll()))
    // The browser blocks storage. Progress then lasts until the page closes.
    .catch(() => update([]));
  return loading;
}

async function store(items: Progress[]) {
  await loadProgress();
  update(items);
  try {
    await (await import('./db.ts')).save(items);
  } catch {
    // As above: kept in memory only.
  }
}

/** Marks a lesson or stage check as done. Doing it again keeps the first date. */
export async function complete(lessonId: string) {
  await loadProgress();
  if (state.done.has(lessonId)) return;
  await store([{ lessonId, completedAt: new Date().toISOString() }]);
}

/** As `complete`, but gives up waiting for slow storage, so a student is never stuck. */
export const completeSoon = (lessonId: string) =>
  Promise.race([complete(lessonId), new Promise<void>((resolve) => setTimeout(resolve, 600))]);

export function exportProgress(): string {
  // The app's first name stays in the file, so that files saved earlier can still be opened.
  return JSON.stringify({ app: 'LearnMusic', version: 1, progress: [...state.done.values()] }, null, 2);
}

const MAX_FILE = 200_000;

/** Reads an exported file. Throws a message for the student if it is not one. */
export function parseProgress(text: string): Progress[] {
  const wrong = new Error('This is not a Pick & Keys progress file.');
  if (text.length > MAX_FILE) throw wrong;
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    throw wrong;
  }
  if (typeof file !== 'object' || file === null || !('app' in file) || file.app !== 'LearnMusic') {
    throw wrong;
  }
  if (!('progress' in file) || !Array.isArray(file.progress)) throw wrong;
  return file.progress.map((item: unknown) => {
    const { lessonId, completedAt } = (item ?? {}) as Partial<Record<string, unknown>>;
    if (typeof lessonId !== 'string' || !/^(guitar|piano)-[1-5]-(\d\d|check)$/.test(lessonId)) throw wrong;
    if (typeof completedAt !== 'string' || Number.isNaN(Date.parse(completedAt))) throw wrong;
    return { lessonId, completedAt };
  });
}

/** Adds progress from a file to what is already here. Returns how many items it held. */
export async function importProgress(text: string): Promise<number> {
  const items = parseProgress(text);
  await store(items);
  return items.length;
}

/** Forgets every finished lesson. Returns false, and changes nothing, if they could not be removed. */
export async function resetProgress(): Promise<boolean> {
  await loadProgress();
  try {
    await (await import('./db.ts')).clear();
  } catch {
    return false;
  }
  setSongsOpened(null);
  state = { ready: true, done: new Map() };
  listeners.forEach((listener) => listener());
  return true;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  void loadProgress();
  return () => listeners.delete(listener);
}

export const useProgress = () => useSyncExternalStore(subscribe, () => state);
