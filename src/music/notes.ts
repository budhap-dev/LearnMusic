import { Note } from 'tonal';

/** "F#4" to 66. Throws on anything that is not a note with an octave. */
export function midi(note: string): number {
  const number = Note.midi(note);
  if (number === null) throw new Error(`"${note}" is not a note with an octave`);
  return number;
}

/** "F#4" to "F#". */
export function pitchClass(note: string): string {
  const name = Note.pitchClass(note);
  if (!name) throw new Error(`"${note}" is not a note`);
  return name;
}

/** Position in the octave from C = 0, so "C#" and "Db" are equal. */
export function chroma(note: string): number {
  const number = Note.chroma(note);
  if (number === undefined || Number.isNaN(number)) throw new Error(`"${note}" is not a note`);
  return number;
}

/** Frequency in hertz, with A4 = 440. */
export function frequency(note: string): number {
  return 440 * 2 ** ((midi(note) - 69) / 12);
}

/** 66 to "F#4". Black keys are named as sharps unless flats are asked for. */
export function noteFromMidi(number: number, spelling: 'sharps' | 'flats' = 'sharps'): string {
  return spelling === 'sharps' ? Note.fromMidiSharps(number) : Note.fromMidi(number);
}

/** True when two notes sound the same, such as "C#4" and "Db4". */
export function soundsSame(a: string, b: string): boolean {
  return midi(a) === midi(b);
}

export function isBlackKey(note: string): boolean {
  return [1, 3, 6, 8, 10].includes(chroma(note));
}
