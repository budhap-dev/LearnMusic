import { expect, it } from 'vitest';
import { paintOn } from './repaint.ts';

it('puts the gradient of a full-size circle exactly over the gradient of the page', () => {
  const [width, height] = [390, 844];
  const angle = (160 * Math.PI) / 180;
  const direction = [Math.sin(angle), -Math.cos(angle)] as const;
  /** How far along the gradient a place on the screen is: 0 is `bg` and 1 is `bg-2`. */
  const onPage = (x: number, y: number) => {
    const length = width * direction[0] + height * direction[1];
    return ((x - width / 2) * direction[0] + (y - height / 2) * direction[1]) / length + 0.5;
  };
  for (const [cx, cy] of [[330, 40], [60, 250], [195, 422]] as const) {
    const radius = 900;
    const [start, end] = [...paintOn(radius, cx, cy, width, height).matchAll(/(-?[\d.]+)px/g)].map(([, px]) => Number(px)) as [number, number];
    for (const [x, y] of [[0, 0], [390, 844], [100, 600]] as const) {
      // In the box around the circle, the gradient starts at the corner and passes through the middle.
      const place = (x - cx) * direction[0] + (y - cy) * direction[1] + radius * (direction[0] + direction[1]);
      expect((place - start) / (end - start)).toBeCloseTo(onPage(x, y), 2);
    }
  }
});
