import { Chord, Interval, Note } from 'tonal';
import { chroma } from './notes.ts';

export interface ParsedChord {
  root: string;
  /** In words: "major", "minor seventh". */
  quality: string;
  /** The bass note of a slash chord, otherwise the root. */
  bass: string;
  /** From the root up, without octaves. */
  notes: string[];
}

/** Reads a chord symbol such as "F#m7" or "D/F#". Throws if it is not one. */
export function parseChord(symbol: string): ParsedChord {
  const [root, type, bass] = Chord.tokenize(symbol);
  const chord = Chord.getChord(type, root);
  if (chord.empty || !chord.tonic) throw new Error(`"${symbol}" is not a chord`);
  return { root: chord.tonic, quality: chord.type, bass: bass || chord.tonic, notes: chord.notes };
}

/** "Em" to "E minor", and "D/F#" to "D major over F#". */
export function chordInWords(symbol: string): string {
  const { root, quality, bass } = parseChord(symbol);
  const name = `${root} ${quality}`;
  return bass === root ? name : `${name} over ${bass}`;
}

/** Chord notes from the bottom up. Inversion 1 starts on the second note, and so on. */
export function invert(symbol: string, inversion: number): string[] {
  const { notes } = parseChord(symbol);
  if (!Number.isInteger(inversion) || inversion < 0 || inversion >= notes.length) {
    throw new Error(`${symbol} has no inversion ${inversion}`);
  }
  return [...notes.slice(inversion), ...notes.slice(0, inversion)];
}

// One usual name for each key, so a song never lands in D# major or Cb minor.
const majorKeys = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const minorKeys = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

function parseKey(key: string) {
  const match = /^([A-G](?:#|b)?) (major|minor)$/.exec(key);
  if (!match?.[1]) throw new Error(`"${key}" is not a key such as "E major"`);
  return { tonic: match[1], mode: match[2] === 'minor' ? ('minor' as const) : ('major' as const) };
}

/** "E major" down 2 to "D major". */
export function transposeKey(key: string, semitones: number): string {
  const { tonic, mode } = parseKey(key);
  const position = (((chroma(tonic) + semitones) % 12) + 12) % 12;
  const name = (mode === 'minor' ? minorKeys : majorKeys)[position];
  return `${name} ${mode}`;
}

// E# and Cb are correct in some keys but hard on a beginner.
const tidy = (note: string) =>
  /^(E#|B#|Cb|Fb)$|##|bb/.test(note) ? Note.simplify(note) : note;

/** Moves chords by a number of semitones, spelled to suit the key they land in. */
export function transposeChords(chords: string[], key: string, semitones: number): string[] {
  if (semitones % 12 === 0) return [...chords];
  const interval = Interval.distance(
    parseKey(key).tonic,
    parseKey(transposeKey(key, semitones)).tonic,
  );
  const move = (note: string) => tidy(Note.transpose(note, interval));

  return chords.map((symbol) => {
    parseChord(symbol);
    const [root, type, bass] = Chord.tokenize(symbol);
    return `${move(root)}${type}${bass ? `/${move(bass)}` : ''}`;
  });
}

/** The shapes a guitarist plays with a capo so that these chords sound. */
export function shapesWithCapo(sounding: string[], key: string, capo: number): string[] {
  return transposeChords(sounding, key, -capo);
}

/** The chords to play when the keyboard's transpose button is set to this number. */
export function chordsWithKeyboardTranspose(
  sounding: string[],
  key: string,
  keyboardTranspose: number,
): string[] {
  return transposeChords(sounding, key, -keyboardTranspose);
}
