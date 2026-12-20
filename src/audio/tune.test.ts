import { expect, it } from 'vitest';
import { gapFor, TUNE } from './tune.ts';

it('fits the tune of any stage into its time', () => {
  for (let notes = 1; notes <= 12; notes += 1) expect(gapFor(notes) * notes).toBeLessThanOrEqual(TUNE + 1e-9);
  expect(gapFor(8)).toBe(0.15);
  expect(gapFor(12)).toBe(0.125);
});
