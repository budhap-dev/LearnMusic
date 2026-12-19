import { beforeEach, describe, expect, it, vi } from 'vitest';
import { paletteOf, parsePreferences, STORAGE_KEY } from './preferences.ts';

const defaults = {
  theme: 'system',
  guitarPalette: 'surf',
  pianoPalette: 'hall',
  motion: 'system',
  instrument: 'guitar',
  guitarHand: 'right',
};

/** Themes as saved by the version before the redesign, and what they become. */
const moved = [
  ['campfire', 'folk', 'folk'],
  ['neon', 'synth', 'synth'],
  ['lounge', 'vinyl', 'vinyl'],
  ['blossom', 'hall', 'hall'],
  ['sunset', 'surf', 'hall'],
  ['something else', 'surf', 'hall'],
] as const;

describe('parsePreferences', () => {
  it('uses the defaults when nothing is stored', () => {
    expect(parsePreferences(null)).toEqual(defaults);
  });

  it('reads stored settings', () => {
    const stored = {
      theme: 'dark',
      guitarPalette: 'synth',
      pianoPalette: 'jazz',
      motion: 'reduced',
      instrument: 'piano',
      guitarHand: 'left',
    };
    expect(parsePreferences(JSON.stringify(stored))).toEqual(stored);
  });

  it('keeps good values and replaces unknown ones', () => {
    expect(parsePreferences('{"theme":"dark","motion":7,"instrument":"ukulele"}')).toEqual({
      ...defaults,
      theme: 'dark',
    });
  });

  it.each(moved)('keeps the old theme %s for both instruments', (palette, guitarPalette, pianoPalette) => {
    const old = { theme: 'dark', palette, motion: 'reduced', instrument: 'piano', guitarHand: 'left' };
    expect(parsePreferences(JSON.stringify(old))).toEqual({
      theme: 'dark',
      guitarPalette,
      pianoPalette,
      motion: 'reduced',
      instrument: 'piano',
      guitarHand: 'left',
    });
  });

  it('shows the theme of the instrument in use', () => {
    const stored = { guitarPalette: 'jazz', pianoPalette: 'vinyl' };
    expect(paletteOf(parsePreferences(JSON.stringify(stored)))).toBe('jazz');
    expect(paletteOf(parsePreferences(JSON.stringify({ ...stored, instrument: 'piano' })))).toBe('vinyl');
  });

  it('uses a new choice before an old one', () => {
    const { guitarPalette, pianoPalette } = parsePreferences('{"palette":"neon","guitarPalette":"folk"}');
    expect([guitarPalette, pianoPalette]).toEqual(['folk', 'synth']);
  });

  it.each(['not json', 'null', '"dark"', '[]'])('uses the defaults for %s', (json) => {
    expect(parsePreferences(json)).toEqual(defaults);
  });
});

describe('setPreferences', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it('saves one change and keeps the others', async () => {
    const { setPreferences } = await import('./preferences.ts');
    setPreferences({ theme: 'dark' });
    setPreferences({ instrument: 'piano' });
    expect(parsePreferences(localStorage.getItem(STORAGE_KEY))).toEqual({
      theme: 'dark',
      guitarPalette: 'surf',
      pianoPalette: 'hall',
      motion: 'system',
      instrument: 'piano',
      guitarHand: 'right',
    });
  });

  it('does not throw when the browser blocks storage', async () => {
    const { setPreferences } = await import('./preferences.ts');
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    expect(() => setPreferences({ theme: 'dark' })).not.toThrow();
    expect(setItem).toHaveBeenCalled();
    setItem.mockRestore();
  });
});
