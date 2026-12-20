import 'fake-indexeddb/auto';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

beforeEach(() => vi.resetModules());

const file = { title: 'A Song', artist: 'Nobody', format: 'chordpro' as const, text: '[G]la' };

it('keeps a file after the page closes, until it is removed', async () => {
  const first = await import('./imports.ts');
  const id = await first.addImport(file);

  vi.resetModules(); // A new visit.
  const second = await import('./imports.ts');
  const { result } = renderHook(() => second.useImports());
  await waitFor(() => expect(result.current).toEqual([expect.objectContaining({ ...file, id })]));
  await second.removeImport(id);
  await waitFor(() => expect(result.current).toEqual([]));
});

it('does not touch progress, and a reset does not touch it', async () => {
  const { addImport } = await import('./imports.ts');
  const progress = await import('./progress.ts');
  await progress.complete('guitar-1-01');
  const id = await addImport(file);
  await progress.resetProgress();
  const { readAll } = await import('./importsDb.ts');
  expect((await readAll()).map((item) => item.id)).toContain(id);
});

it('fails, and shows nothing, when the browser cannot store it', async () => {
  vi.doMock('./importsDb.ts', () => ({ readAll: () => Promise.resolve([]), save: () => Promise.reject(new Error('blocked')) }));
  const { addImport, useImports } = await import('./imports.ts');
  await expect(addImport(file)).rejects.toThrow('blocked');
  expect(renderHook(() => useImports()).result.current).toEqual([]);
  vi.doUnmock('./importsDb.ts');
});
