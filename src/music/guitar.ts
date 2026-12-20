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

/** Where to play a note with the hand by the nut. One finger for each fret. Null if it is too low or too high. */
export function firstPosition(note: string): { string: number; fret: number; finger?: number } | null {
  const pitch = midi(note);
  const string = [1, 2, 3, 4, 5, 6].find((number) => midi(openString(number)) <= pitch);
  if (!string) return null;
  const fret = pitch - midi(openString(string));
  if (fret > 12) return null;
  return { string, fret, ...(fret > 0 && fret < 5 && { finger: fret }) };
}

/** What lessons and songs call a shape. */
export const shapeName = ({ name, chord }: { name?: string; chord: string }) => name ?? chord;
