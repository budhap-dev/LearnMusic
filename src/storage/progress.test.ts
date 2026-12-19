import 'fake-indexeddb/auto';
import { beforeEach, expect, it, vi } from 'vitest';
import { parseProgress } from './progress.ts';

const item = { lessonId: 'guitar-1-01', completedAt: '2026-01-02T03:04:05.000Z' };
const file = (progress: unknown) => JSON.stringify({ app: 'LearnMusic', version: 1, progress });

beforeEach(() => vi.resetModules());

it('remembers finished lessons after the page closes', async () => {
  const first = await import('./progress.ts');
  await first.complete('piano-1-01');
  const saved = first.exportProgress();

  vi.resetModules(); // A new visit.
  const second = await import('./progress.ts');
  await second.loadProgress();
  expect(second.exportProgress()).toBe(saved);
  expect(saved).toContain('piano-1-01');

  await second.complete('piano-1-01');
  expect(second.exportProgress()).toBe(saved); // The first date is kept.
});

it('adds progress from a file to what is already there', async () => {
  const progress = await import('./progress.ts');
  await progress.complete('piano-1-02');
  expect(await progress.importProgress(file([item]))).toBe(1);
  const ids = parseProgress(progress.exportProgress()).map(({ lessonId }) => lessonId);
  expect(ids).toEqual(expect.arrayContaining(['piano-1-02', 'guitar-1-01']));
});

it.each([
  'not json',
  'null',
  '{}',
  file('x'),
  file([null]),
  file([{ ...item, lessonId: '<script>' }]),
  file([{ ...item, completedAt: 'soon' }]),
  'x'.repeat(300_000),
])('refuses a file that is not progress: %.30s', (text) => {
  expect(() => parseProgress(text)).toThrow('not a Pick & Keys progress file');
});
