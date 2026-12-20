import type { Tune } from '../../../content/schema.ts';

const SIZE = 4;

/** Splits a tune into four bars at a time for practice. A short end joins the part before it. */
export function parts({ notes, beatsPerBar }: Tune): [number, number][] {
  // Triplets do not add up exactly.
  const bars = Math.round(notes.reduce((sum, { length }) => sum + length, 0) / beatsPerBar);
  const count = Math.max(1, Math.round(bars / SIZE));
  return Array.from({ length: count }, (_, i) => [
    i * SIZE + 1,
    i === count - 1 ? bars : (i + 1) * SIZE,
  ]);
}
