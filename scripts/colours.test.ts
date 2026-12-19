import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Colour = [number, number, number];

const themes = readFileSync('src/themes.css', 'utf8');
const shared = readFileSync('src/index.css', 'utf8');

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Colour;

/** The light and dark value of each solid colour in the rule that starts with a selector. */
function colours(css: string, selector: string): Record<string, [Colour, Colour]> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`There is no rule for ${selector}`);
  const rule = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries(
    [...rule.matchAll(/--([\w-]+): (?:light-dark\((#\w{6}), (#\w{6})\)|(#\w{6}));/g)].map(
      ([, name, light, dark, both]) => [name!, [channels(light ?? both!), channels(dark ?? both!)]],
    ),
  );
}

/** A see-through colour on top of another, and also one point along a gradient. */
const over = (top: Colour, below: Colour, opacity: number) =>
  top.map((value, i) => value * opacity + below[i]! * (1 - opacity)) as Colour;

function luminance(colour: Colour) {
  const [r, g, b] = colour.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as Colour;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Colour, b: Colour) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** One number from themes.css, so that this test follows the real value. */
function number(pattern: RegExp) {
  const found = pattern.exec(themes);
  if (!found) throw new Error(`themes.css has nothing like ${pattern}`);
  return Number(found[1]);
}
const tint = [number(/--tint: light-dark\([^%]*text\) (\d+)%/) / 100, number(/--tint: .*text\) (\d+)%[^%]*$/m) / 100];
const surface = [number(/--surface: light-dark\(rgb\(255 255 255 \/ (\d+)%/) / 100, number(/--surface: .*\/ (\d+)%\)\);/) / 100];
const picture = [number(/\[data-palette\] \{[^}]*--picture: ([\d.]+)/), number(/data-theme='dark'\] \{\s*--picture: ([\d.]+)/)];

const white: Colour = [255, 255, 255];
const names = ['bg', 'bg-2', 'text', 'muted', 'on-text', 'lane', 'lane-block', 'wood', 'felt', 'spark'];
const fixed = colours(shared, ':root');
const palettes = [...themes.matchAll(/^\[data-palette='(\w+)'\] \{/gm)].map(([, id]) => id!);

it('finds every theme and every see-through layer', () => {
  expect(palettes).toEqual(['surf', 'jazz', 'hall', 'synth', 'folk', 'vinyl']);
  expect({ tint, surface, picture }).toEqual({ tint: [0.15, 0.13], surface: [0.42, 0.1], picture: [0.13, 0.1] });
});

describe.each(palettes)('%s', (id) => {
  const own = colours(themes, `[data-palette='${id}']`);

  it('sets every themed colour and no others', () => {
    expect(Object.keys(own).sort()).toEqual([...names].sort());
  });

  it.each([
    ['up', 0],
    ['down', 1],
  ] as const)('is easy to read with the lights %s', (_, mode) => {
    const value = (name: string) => (own[name] ?? fixed[name])![mode];
    const tooLow: [string, number][] = [];
    const check = (label: string, a: Colour, b: Colour, least: number) => {
      const ratio = contrast(a, b);
      if (ratio < least) tooLow.push([label, Number(ratio.toFixed(2))]);
    };

    // Along the whole gradient, with and without a drawing behind, and with a panel on top.
    for (let tenth = 0; tenth <= 10; tenth++) {
      const paint = over(value('bg-2'), value('bg'), tenth / 10);
      for (const [place, page] of [
        ['page', paint],
        ['drawing', over(value('text'), paint, picture[mode]!)],
      ] as const) {
        for (const [layer, ground] of [
          ['', page],
          [' under tint', over(value('text'), page, tint[mode]!)],
          [' under surface', over(white, page, surface[mode]!)],
        ] as const) {
          for (const name of ['text', 'muted']) check(`${name} on ${place}${layer}, ${tenth}`, value(name), ground, 4.5);
        }
      }
    }
    check('on-text on text', value('on-text'), value('text'), 4.5);

    // The dark ground of the diagrams.
    for (const ground of ['lane', 'lane-block']) check(`pearl on ${ground}`, value('pearl'), value(ground), 4.5);
    check('inlay on lane', value('inlay'), value('lane'), 4.5);
    const fingers = ['pop-1', 'pop-2', 'pop-3', 'pop-4', 'pop-5'];
    for (const name of [...fingers, 'string', 'inlay', 'spark', 'now', 'ok', 'bone', 'fret']) {
      for (const ground of ['wood', 'lane']) check(`${name} on ${ground}`, value(name), value(ground), 3);
    }
    for (const finger of fingers) check(`on-finger on ${finger}`, value('on-finger'), value(finger), 4.5);
    check('on-now on now', value('on-now'), value('now'), 4.5);

    expect(tooLow).toEqual([]);
  });
});
