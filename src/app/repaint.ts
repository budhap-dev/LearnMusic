import { getPreferences, paletteOf, setPreferences, type Palette, type Preferences } from '../storage/preferences.ts';
import { isMotionReduced } from '../storage/useReducedMotion.ts';
import { CHANGE, copy, leave } from './ghost.ts';

/** The old paint, and the new one growing over it. Only one change shows at a time. */
let layers: HTMLElement[] = [];

function clear() {
  layers.forEach((layer) => layer.remove());
  layers = [];
}

function div(className: string, style: Partial<CSSStyleDeclaration> = {}) {
  const element = document.createElement('div');
  element.className = className;
  Object.assign(element.style, style);
  return element;
}

/**
 * The page's gradient as it looks on a circle in the middle of which is (x, y), so that at its full
 * size the circle lies exactly over the page. The circle reaches further than the page does.
 */
export function paintOn(radius: number, x: number, y: number, width: number, height: number): string {
  const angle = (160 * Math.PI) / 180;
  const [along, down] = [Math.sin(angle), -Math.cos(angle)];
  const length = width * along + height * down;
  const middle = radius * (along + down) + (width / 2 - x) * along + (height / 2 - y) * down;
  const at = (place: number) => `${Math.round(place * 10) / 10}px`;
  return `linear-gradient(160deg, var(--bg) ${at(middle - length / 2)}, var(--bg-2) ${at(middle + length / 2)})`;
}

function grow(from: Palette, to: Palette, x: number, y: number) {
  clear();
  const { innerWidth: width, innerHeight: height } = window;
  // Far enough to reach the corner that is furthest away.
  const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 8;

  const old = div('paint-layer');
  old.dataset.palette = from;
  old.append(div('paint-fill'));
  document.body.prepend(old);

  const next = div('paint-layer');
  next.dataset.palette = to;
  const circle = div('paint-circle', {
    left: `${x - radius}px`,
    top: `${y - radius}px`,
    width: `${radius * 2}px`,
    height: `${radius * 2}px`,
    background: paintOn(radius, x, y, width, old.clientHeight),
  });
  next.append(circle);
  old.after(next);
  const mine = [old, next];
  layers = mine;
  const done = () => {
    if (layers === mine) clear();
  };
  circle.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], CHANGE).finished.then(done, done);
}

/**
 * Changes the theme or the instrument. The new paint grows as a circle from what was pressed,
 * behind the page, and the neck and the keys cross-fade. The change itself happens at once, so
 * the next tap always works.
 */
export function repaint(pressed: Element | null, change: Partial<Preferences>) {
  const before = getPreferences();
  const from = paletteOf(before);
  if (!pressed || isMotionReduced() || typeof pressed.animate !== 'function') {
    setPreferences(change);
    return;
  }
  const { left, top, width, height } = pressed.getBoundingClientRect();
  const swaps = change.instrument !== undefined && change.instrument !== before.instrument;
  const pictures = swaps ? [...document.querySelectorAll<HTMLElement>('[data-picture]')].map(copy) : [];

  setPreferences(change);
  const to = paletteOf(getPreferences());
  if (to !== from) grow(from, to, left + width / 2, top + height / 2);
  if (!swaps) return;
  // The copies keep the colours they had.
  for (const { node } of pictures) node.dataset.palette = from;
  pictures.forEach((picture) => leave(picture, [{ opacity: 1 }, { opacity: 0 }]));
  // Before the next paint, once React has drawn the other instrument.
  requestAnimationFrame(() => {
    for (const picture of document.querySelectorAll('[data-picture]')) {
      picture.animate([{ opacity: 0 }, { opacity: 1 }], CHANGE);
    }
  });
}
