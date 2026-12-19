import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const script = /<script>([\s\S]*?)<\/script>/.exec(readFileSync('index.html', 'utf8'))![1]!;

/** Runs the script in index.html as a browser would, and returns what it sets on the page. */
function dataset(saved: object | string | null): Record<string, string> {
  const data: Record<string, string> = { palette: 'surf' };
  const text = typeof saved === 'string' || saved === null ? saved : JSON.stringify(saved);
  runInNewContext(script, {
    localStorage: { getItem: () => text },
    document: { documentElement: { dataset: data } },
  });
  return data;
}

// src/storage/preferences.test.ts checks that the app itself makes the same choices.
describe('the theme before the first paint', () => {
  it.each([
    ['nothing saved', null, 'surf'],
    ['damaged settings', 'not json', 'surf'],
    ['a piano student with no theme', { instrument: 'piano' }, 'hall'],
    ['the old default on guitar', { palette: 'sunset' }, 'surf'],
    ['the old default on piano', { palette: 'sunset', instrument: 'piano' }, 'hall'],
    ['old Campfire', { palette: 'campfire' }, 'folk'],
    ['old Neon synth', { palette: 'neon', instrument: 'piano' }, 'synth'],
    ['old Vinyl lounge', { palette: 'lounge' }, 'vinyl'],
    ['old Blossom', { palette: 'blossom' }, 'hall'],
    ['a guitar theme', { guitarPalette: 'jazz', pianoPalette: 'vinyl' }, 'jazz'],
    ['a piano theme', { guitarPalette: 'jazz', pianoPalette: 'vinyl', instrument: 'piano' }, 'vinyl'],
    ['a new choice and an old one', { palette: 'neon', guitarPalette: 'folk' }, 'folk'],
  ])('is right for %s', (_, saved, palette) => {
    expect(dataset(saved).palette).toBe(palette);
  });

  it('keeps the other settings', () => {
    expect(dataset({ theme: 'dark', motion: 'reduced', instrument: 'piano', palette: 'neon' })).toEqual({
      theme: 'dark',
      motion: 'reduced',
      instrument: 'piano',
      palette: 'synth',
    });
  });
});
