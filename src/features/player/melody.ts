import type { Tune } from '../../../content/schema.ts';

/** The notes of some bars, without the rests, with the beat each one starts on. */
function cutNotes<N extends { note: string | null; length: number }>(notes: N[], beatsPerBar: number, bars?: [number, number]) {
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

/** The tune as a piano plays it: the melody an octave higher, when the tune says so. */
export const forPiano = (tune: Tune): Tune =>
  tune.pianoOctave
    ? {
        ...tune,
        notes: tune.notes.map((item) =>
          item.note ? { ...item, note: item.note.replace(/\d$/, (octave) => String(Number(octave) + tune.pianoOctave!)) } : item,
        ),
      }
    : tune;

/** The tune's melody, which the right hand plays on piano. */
export const cut = ({ notes, beatsPerBar }: Tune, bars?: [number, number]) => cutNotes(notes, beatsPerBar, bars);

/** The piano's left hand, or nothing if the tune has none. */
export const cutLeft = ({ left, beatsPerBar }: Tune, bars?: [number, number]) =>
  left ? cutNotes(left, beatsPerBar, bars) : [];

export type MelodyNote = ReturnType<typeof cut>[number];
export type LeftNote = ReturnType<typeof cutLeft>[number];

export type Hands = 'right' | 'left' | 'both';

/** The hands a tune can be played with on piano, best first. */
export const handsOf = (tune: Tune): Hands[] => (tune.left ? ['both', 'right', 'left'] : ['right']);
