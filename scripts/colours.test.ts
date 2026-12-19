import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/index.css', 'utf8');

/** The light and dark value of each colour in the rule that starts with a selector. */
function colours(selector: string): Record<string, [string, string]> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`${selector} is not in index.css`);
  const rule = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries(
    [...rule.matchAll(/--([\w-]+): light-dark\((#\w{6}), (#\w{6})\)/g)].map(
      ([, name, light, dark]) => [name!, [light!, dark!]],
    ),
  );
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const value = parseInt(hex.slice(i, i + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

const themed = ['bg', 'surface', 'text', 'muted', 'guitar', 'piano', 'on-accent'];
const fixed = colours(':root');
const solid = ['guitar', 'piano', 'ok', 'pop-1', 'pop-2', 'pop-3', 'pop-4', 'pop-5'];
const palettes = [...css.matchAll(/^\[data-palette='(\w+)'\] \{/gm)].map(([, id]) => id!);

it('finds every theme', () => {
  expect(palettes).toEqual(['classic', 'vinyl', 'concert', 'jazz', 'festival']);
});

describe.each(palettes)('%s', (id) => {
  const own = colours(`[data-palette='${id}']`);
  const all = { ...fixed, ...own };

  it('sets every themed colour and no others', () => {
    const extra = id === 'classic' ? ['lane', 'hand'] : [];
    expect(Object.keys(own).sort()).toEqual([...themed, ...extra].sort());
  });

  it.each(['light', 'dark'] as const)('is easy to read when %s', (mode) => {
    const value = (name: string) => all[name]![mode === 'light' ? 0 : 1];
    const pairs = [
      ...['text', 'muted', ...solid].flatMap((name) => [[name, 'bg'], [name, 'surface']] as const),
      ...solid.map((name) => ['on-accent', name] as const),
    ];
    const tooLow = pairs.filter(([a, b]) => contrast(value(a), value(b)) < 4.5);
    expect(tooLow).toEqual([]);
  });
});
