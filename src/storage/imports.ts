import { useSyncExternalStore } from 'react';

// Songs that the student added from files. They never leave this device.

export interface ImportedFile {
  id: string;
  title: string;
  artist: string;
  format: 'chordpro' | 'musicxml';
  /** The whole file, so that a later version of the app can read more from it. */
  text: string;
  addedAt: string;
}

/** Null until the saved files have been read. */
let files: readonly ImportedFile[] | null = null;
const listeners = new Set<() => void>();

function update(next: readonly ImportedFile[]) {
  files = [...next].sort((a, b) => a.title.localeCompare(b.title, 'en') || a.addedAt.localeCompare(b.addedAt));
  listeners.forEach((listener) => listener());
}

let loading: Promise<void> | undefined;
export function loadImports(): Promise<void> {
  loading ??= import('./importsDb.ts')
    .then(async (db) => update(await db.readAll()))
    .catch(() => update([])); // The browser blocks storage.
  return loading;
}

/** Keeps a file on this device, and returns its id. Fails if the browser cannot store it. */
export async function addImport(file: Omit<ImportedFile, 'id' | 'addedAt'>): Promise<string> {
  await loadImports();
  const added = { ...file, id: crypto.randomUUID(), addedAt: new Date().toISOString() };
  await (await import('./importsDb.ts')).save(added);
  update([...(files ?? []), added]);
  return added.id;
}

export async function removeImport(id: string): Promise<void> {
  await (await import('./importsDb.ts')).remove(id);
  update((files ?? []).filter((file) => file.id !== id));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  void loadImports();
  return () => listeners.delete(listener);
}

export const useImports = () => useSyncExternalStore(subscribe, () => files);
