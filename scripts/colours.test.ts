import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const themes = readFileSync('src/themes.css', 'utf8');
const shared = readFileSync('src/index.css', 'utf8');

/** The light and dark value of each colour in the rule that starts with a selector. */
function colours(css: string, selector: string): Record<string, [string, string]> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`There is no rule for ${selector}`);
  const rule = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries(
    [...rule.matchAll(/--([\w-]+): light-dark\((#\w{6}), (#\w{6})\)/g)].map(
      ([, name, light, dark]) => [name!, [light!, dark!]],
    ),
  );
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** The same sum as `color-mix(in srgb, …)`, and as one point along a gradient. */
function mix(a: string, b: string, shareOfA: number) {
  const other = channels(b);
  return `#${channels(a)
    .map((value, i) => Math.round(value * shareOfA + other[i]! * (1 - shareOfA)).toString(16).padStart(2, '0'))
    .join('')}`;
}

function luminance(hex: string) {
  const [r, g, b] = channels(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

const accents = ['guitar', 'piano', 'stage-1', 'stage-2', 'stage-3', 'stage-4', 'stage-5'];
const pictures = ['scene-1', 'scene-2', 'scene-3', 'scene-4'];
const themed = ['bg', 'bg-2', 'surface', 'text', 'muted', 'blend', 'on-accent', ...accents, ...pictures];
const fixed = colours(shared, ':root');
const solid = [...accents, 'blend', 'ok', 'pop-1', 'pop-2', 'pop-3', 'pop-4', 'pop-5'];
const palettes = [...themes.matchAll(/^\[data-palette='(\w+)'\] \{/gm)].map(([, id]) => id!);

it('finds every theme', () => {
  expect(palettes).toEqual(['sunset', 'neon', 'lounge', 'campfire', 'blossom']);
});

describe.each(palettes)('%s', (id) => {
  const own = colours(themes, `[data-palette='${id}']`);
  const all = { ...fixed, ...own };

  it('sets every themed colour and no others', () => {
    expect(Object.keys(own).sort()).toEqual([...themed].sort());
  });

  it.each(['light', 'dark'] as const)('is easy to read when %s', (mode) => {
    const value = (name: string) => all[name]![mode === 'light' ? 0 : 1];
    const pairs: [string, string, string][] = [];
    for (const name of ['text', 'muted', ...solid]) {
      for (const page of ['bg', 'bg-2', 'surface']) pairs.push([`${name} on ${page}`, value(name), value(page)]);
    }
    for (const name of solid) pairs.push([`on-accent on ${name}`, value('on-accent'), value(name)]);

    // Headers and buttons fade from the accent colour to the blend colour.
    for (const name of accents) {
      for (const share of [0.2, 0.4, 0.6, 0.8]) {
        pairs.push([
          `on-accent on ${name} mixed with blend`,
          value('on-accent'),
          mix(value(name), value('blend'), share),
        ]);
      }
    }

    // The picture behind the pages. The shares are those of .tint in themes.css.
    for (const name of ['text', 'muted']) {
      for (const tint of ['guitar', 'piano', 'blend']) {
        pairs.push([`${name} on the picture`, value(name), mix(value(tint), value('bg-2'), 0.12)]);
      }
    }

    const tooLow = pairs
      .map(([label, a, b]) => [label, Number(contrast(a, b).toFixed(2))] as const)
      .filter(([, ratio]) => ratio < 4.5);
    expect(tooLow).toEqual([]);
  });
});
