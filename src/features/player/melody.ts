import type { Tune } from '../../../content/schema.ts';

/** The notes of some bars, without the rests, with the beat each one starts on. */
export function cut({ notes, beatsPerBar }: Tune, bars?: [number, number]) {
  const from = bars ? (bars[0] - 1) * beatsPerBar : 0;
  const to = bars ? bars[1] * beatsPerBar : Infinity;
  const close = 1e-4; // Triplets do not add up exactly.
  let beat = 0;
  return notes.flatMap(({ note, ...rest }) => {
    const start = beat;
    beat += rest.length;
    if (!note || start < from - close || start >= to - close) return [];
    // A note held over the end of these bars is cut there.
    return [{ ...rest, note, beat: start - from, length: Math.min(rest.length, to - start) }];
  });
}

export type MelodyNote = ReturnType<typeof cut>[number];
