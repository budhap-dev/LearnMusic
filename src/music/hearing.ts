import { chroma as place, frequency, midi, noteFromMidi } from './notes.ts';

// Works out how well a sound fits a chord. One number for each note says how strongly it
// sounds, and those are compared with what each chord should look like.

/** The lowest and highest notes to look at: string 6 of a guitar, and well above its top chord notes. */
export const LOWEST_NOTE = midi('E2');
const HIGHEST_NOTE = midi('E6');
export const NOTES = HIGHEST_NOTE - LOWEST_NOTE + 1;
/** Samples needed to tell the two lowest notes apart. About a third of a second. */
export const CHORD_SAMPLES = 16384;

/** How strongly one frequency sounds (the Goertzel method). */
function strengthAt(samples: Float32Array, sampleRate: number, hertz: number): number {
  const turn = 2 * Math.cos((2 * Math.PI * hertz) / sampleRate);
  let one = 0;
  let two = 0;
  for (const sample of samples) {
    const next = sample + turn * one - two;
    two = one;
    one = next;
  }
  return Math.sqrt(Math.max(0, one * one + two * two - turn * one * two));
}

/** How strongly each note sounds, from E2 up in semitones. The strongest is 1. Null for silence. */
export function strengthsOf(samples: Float32Array, sampleRate: number): number[] | null {
  // Fading both ends stops a note from spilling over into its neighbours.
  const faded = samples.map((sample, i) => sample * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / samples.length)));
  const strengths = Array.from({ length: NOTES }, (_, i) => {
    const hertz = frequency(noteFromMidi(LOWEST_NOTE + i));
    // A guitar is never exactly in tune, so look a little to each side too.
    return Math.max(...[-20, 0, 20].map((cents) => strengthAt(faded, sampleRate, hertz * 2 ** (cents / 1200))));
  });
  const most = Math.max(...strengths);
  return most > 0 ? strengths.map((strength) => strength / most) : null;
}

/** The twelve notes from C, whatever their octave. */
function inOneOctave(strengths: readonly number[]): number[] {
  const sums = Array<number>(12).fill(0);
  strengths.forEach((strength, i) => (sums[(LOWEST_NOTE + i) % 12]! += strength));
  return sums;
}

/** What a string sounds besides its own note: its octaves, then its fifth, then its major third. */
const overtones: [number, number][] = [
  [0, 1],
  [7, 0.2],
  [4, 0.1],
];

function pictureOf(places: readonly number[]): number[] {
  const picture = Array<number>(12).fill(0);
  for (const root of places) for (const [step, level] of overtones) picture[(root + step) % 12]! += level;
  return picture;
}

/** 1 when two pictures have the same shape, and 0 when they share nothing. */
function alike(a: readonly number[], b: readonly number[]): number {
  const size = (all: readonly number[]) => Math.hypot(...all);
  return a.reduce((sum, value, i) => sum + value * b[i]!, 0) / (size(a) * size(b) || 1);
}

const triads = Array.from({ length: 24 }, (_, i) => {
  const root = i % 12;
  return [root, (root + (i < 12 ? 4 : 3)) % 12, (root + 7) % 12];
});

const key = (places: readonly number[]) => [...new Set(places)].sort((a, b) => a - b).join();

export type Verdict = 'matched' | 'not sure' | 'try again';

/** What was heard. Only numbers: no sound is kept. */
export interface Heard {
  /** How loud it was, from 0 to 1. */
  level: number;
  /** For a note: its number, where 60 is middle C and 0.5 is half a fret. Null if it was not clear. */
  pitch?: number | null;
  /** For a chord: how strongly each note sounds, from E2 up. */
  strengths?: number[];
}

/**
 * Compares the pitch that was heard with the note that should be played.
 * Whole octaves out is "not sure": in the trial on a real guitar, open string 1 was once heard
 * two octaves low, because string 6 rang along. A student almost never plays a note that far off.
 */
export function noteVerdict(wanted: string, pitch: number | null | undefined): Verdict {
  if (pitch === null || pitch === undefined) return 'not sure';
  const off = pitch - midi(wanted);
  const octaves = Math.round(off / 12);
  if (Math.abs(off) < 0.5) return 'matched';
  return octaves !== 0 && Math.abs(off - octaves * 12) < 0.5 ? 'not sure' : 'try again';
}

/**
 * True for notes from the lowest to the highest that the trial on a real guitar recognised,
 * on 22 December 2026. Listening is offered only for music inside them. See ARCHITECTURE.md.
 */
export const triedOnGuitar = (note: string) => midi(note) >= midi('E2') && midi(note) <= midi('G4');

export interface ChordFit {
  verdict: Verdict;
  /** How well the sound fits the chord, from 0 to 1. */
  fit: number;
  /** How well it fits the best other major or minor chord. */
  rival: number;
}

// First guesses, from generated sounds. The trial on real instruments decides the final ones.
const GOOD_FIT = 0.75;
const CLEAR_LEAD = 0.02;

/** Compares a sound with the notes of the chord that should be played, such as ["C", "E", "G"]. */
export function fitChord(strengths: readonly number[], notes: readonly string[]): ChordFit {
  const heard = inOneOctave(strengths);
  const wanted = notes.map(place);
  const fit = alike(heard, pictureOf([...new Set(wanted)]));
  const others = triads.filter((triad) => key(triad) !== key(wanted));
  const rival = Math.max(...others.map((triad) => alike(heard, pictureOf(triad))));
  const lead = fit - rival;
  const verdict = fit >= GOOD_FIT && lead >= CLEAR_LEAD ? 'matched' : lead <= -CLEAR_LEAD ? 'try again' : 'not sure';
  return { verdict, fit, rival };
}
