import { parseChord } from './chords.ts';
import { chroma, isBlackKey, midi, noteFromMidi } from './notes.ts';

/** By the number of notes. A hand cannot play six at once, so those have no fingers. */
const fingerings: Record<number, number[]> = { 2: [1, 5], 3: [1, 3, 5], 4: [1, 2, 3, 5], 5: [1, 2, 3, 4, 5] };

/** A chord in the right hand, from its root in the octave above middle C. */
export function rightHand(symbol: string): { notes: string[]; fingers: number[] } {
  const { root, notes } = parseChord(symbol.split('/')[0]!);
  // Tonal lists notes from the root up, so each one is the next of its name above the last.
  let previous = midi(`${root}4`) - 1;
  // B#4 and Cb4 are numbered from the wrong side of C. Keep the root between C4 and B4.
  if (previous + 1 > 71) previous -= 12;
  if (previous + 1 < 60) previous += 12;
  const placed = notes.map((name) => {
    const step = (((chroma(name) - (previous + 1)) % 12) + 12) % 12;
    previous = previous + 1 + step;
    const octave = [4, 5, 3, 6].find((o) => midi(`${name}${o}`) === previous)!;
    return `${name}${octave}`;
  });
  return { notes: placed, fingers: fingerings[placed.length] ?? [] };
}

/** The bass note of a chord, in the octave below middle C. */
export function leftHand(symbol: string): string {
  const { bass } = parseChord(symbol);
  const octave = [3, 2, 4].find((o) => midi(`${bass}${o}`) >= 48 && midi(`${bass}${o}`) < 60)!;
  return `${bass}${octave}`;
}

/** The keys to draw: from `from` to `to`, made wider to take in every note. Both ends are white keys. */
export function keysFor(notes: readonly string[], from: string, to: string): [string, string] {
  const low = Math.min(midi(from), ...notes.map(midi));
  const high = Math.max(midi(to), ...notes.map(midi));
  const white = (number: number, step: number) => (isBlackKey(noteFromMidi(number)) ? number + step : number);
  return [noteFromMidi(white(low, -1)), noteFromMidi(white(high, 1))];
}
