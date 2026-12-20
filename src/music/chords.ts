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

/** Other ways to write the same chord, and how the app writes it. */
const otherNames: [RegExp, string][] = [
  [/^(M|Maj|MAJ|ma|maj|major)$/, ''],
  [/^(min|mi|minor|-)$/, 'm'],
  [/^(M7|Maj7|MAJ7|ma7|Δ7?|major7)$/, 'maj7'],
  [/^(min7|mi7|minor7|-7)$/, 'm7'],
  [/^sus$/, 'sus4'],
  [/^(add2|2)$/, 'add9'],
];

/** A chord as the app writes it, such as "Cmaj7" for "CM7". Null if it is not a chord. */
export function tidyChord(written: string): string | null {
  const [root, type, bass] = Chord.tokenize(written.trim().replaceAll('♯', '#').replaceAll('♭', 'b'));
  if (!root) return null;
  const plain = type.replace(/[()\s]/g, '');
  const name = otherNames.find(([other]) => other.test(plain))?.[1] ?? plain;
  const symbol = `${root}${name}${bass && bass !== root ? `/${bass}` : ''}`;
  try {
    return parseChord(symbol).notes.length > 1 ? symbol : null;
  } catch {
    return null;
  }
}

const inMajor: Record<number, string> = { 0: 'major', 2: 'minor', 4: 'minor', 5: 'major', 7: 'major', 9: 'minor' };

/** The key that fits some chords best. The first and last chord decide between close ones. */
export function likelyKey(chords: string[]): string {
  const read = chords.map((symbol) => {
    const { root, notes } = parseChord(symbol);
    const third = notes[1] ? (chroma(notes[1]) - chroma(root) + 12) % 12 : 4;
    return { at: chroma(root), mode: third === 3 ? 'minor' : 'major' };
  });
  let best = { key: 'C major', points: -1 };
  for (let tonic = 0; tonic < 12; tonic++) {
    for (const mode of ['major', 'minor'] as const) {
      // A minor key has the chords of the major key three semitones up.
      const home = mode === 'major' ? tonic : tonic + 3;
      const fits = read.filter((chord) => inMajor[(chord.at - home + 24) % 12] === chord.mode).length;
      const isTonic = (chord?: (typeof read)[number]) => chord?.at === tonic && chord.mode === mode;
      const points = fits + (isTonic(read[0]) ? 1.1 : 0) + (isTonic(read.at(-1)) ? 1 : 0);
      if (points > best.points) best = { key: `${(mode === 'major' ? majorKeys : minorKeys)[tonic]} ${mode}`, points };
    }
  }
  return best.key;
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
