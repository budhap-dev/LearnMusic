import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parsePreferences, STORAGE_KEY } from './preferences.ts';

const defaults = { theme: 'system', palette: 'sunset', motion: 'system', instrument: 'guitar', guitarHand: 'right' };

describe('parsePreferences', () => {
  it('uses the defaults when nothing is stored', () => {
    expect(parsePreferences(null)).toEqual(defaults);
  });

  it('reads stored settings', () => {
    const stored = { theme: 'dark', palette: 'neon', motion: 'reduced', instrument: 'piano', guitarHand: 'left' };
    expect(parsePreferences(JSON.stringify(stored))).toEqual(stored);
  });

  it('keeps good values and replaces unknown ones', () => {
    expect(parsePreferences('{"theme":"dark","motion":7,"instrument":"ukulele"}')).toEqual({
      ...defaults,
      theme: 'dark',
    });
  });

  it('moves an old theme to the default', () => {
    expect(parsePreferences('{"palette":"jazz"}')).toEqual(defaults);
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
      palette: 'sunset',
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
