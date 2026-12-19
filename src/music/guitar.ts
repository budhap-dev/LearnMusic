import { midi, noteFromMidi } from './notes.ts';

/** Standard tuning, from string 6 (lowest) to string 1. */
export const openStrings = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] as const;

/** String 6 is the lowest and string 1 the highest, as players count them. */
export function openString(string: number): string {
  const note = openStrings[6 - string];
  if (!note) throw new Error(`A guitar has no string ${string}`);
  return note;
}

/** The note at a fret. Fret 0 is the open string. */
export function noteAt(string: number, fret: number): string {
  return noteFromMidi(midi(openString(string)) + fret);
}

/** The notes a shape sounds, lowest string first. Muted strings are left out. */
export function shapeNotes(frets: readonly (number | 'x')[]): string[] {
  return frets.flatMap((fret, index) => (fret === 'x' ? [] : [noteAt(6 - index, fret)]));
}

/** What lessons and songs call a shape. */
export const shapeName = ({ name, chord }: { name?: string; chord: string }) => name ?? chord;
