import type { GuitarShape } from '../../../content/schema.ts';
import { parseChord } from '../../music/chords.ts';
import { noteAt } from '../../music/guitar.ts';
import { fitChord, type Verdict } from '../../music/hearing.ts';
import { midi, noteFromMidi } from '../../music/notes.ts';
import { rightHand } from '../../music/piano.ts';
import type { Instrument } from '../../storage/preferences.ts';
import { shapeOf } from '../chords.ts';

// What to play in the listening trial, and how to count the answers. The results decide
// which parts of listening are good enough for lessons. See PR 24 in docs/PLAN.md.

export type PartId = 'notes' | 'chords' | 'slips';

export interface Prompt {
  part: PartId;
  /** What to play, in words: "C4" for a note, "C" for a chord. */
  play: string;
  /** What the app should be checking for. With a finger wrong on purpose, it is another chord. */
  wanted: string;
  title: string;
  how?: string;
  place?: { string: number; fret: number; finger?: number };
  shape?: GuitarShape;
  /** The piano keys to press. */
  keys?: { note: string; finger?: number }[];
}

/** What was heard. Only numbers: no sound is kept. */
export interface Heard {
  /** How loud it was, from 0 to 1. */
  level: number;
  /** For a note: its number, where 60 is middle C and 0.5 is half a fret. Null if it was not clear. */
  pitch?: number | null;
  /** For a chord: how strongly each note sounds, from E2 up. */
  strengths?: number[];
}

export interface Result {
  part: PartId;
  play: string;
  wanted: string;
  heard: Heard;
}

export const partNames: Record<PartId, string> = {
  notes: 'Single notes',
  chords: 'Chords',
  slips: 'Chords with one finger wrong',
};

/** Open strings, then the notes of the first lessons. */
const frets: [number, number][] = [
  [6, 0], [5, 0], [4, 0], [3, 0], [2, 0], [1, 0],
  [1, 1], [1, 3], [2, 1], [2, 3], [3, 2], [4, 2],
];
const pianoNotes = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'C5', 'F#4', 'C3', 'G3'];
const chords: Record<Instrument, string[]> = {
  guitar: ['Em', 'G', 'C', 'D', 'A', 'E', 'Am', 'Dm'],
  piano: ['C', 'F', 'G', 'Am', 'Dm', 'Em'],
};
/** The chord a lesson would want, the one that a common slip gives, and how to make that slip. */
const slips: Record<Instrument, [string, string, string][]> = {
  guitar: [
    ['C', 'Cmaj7', 'Lift finger 1, so that string 2 is open.'],
    ['Am', 'Asus2', 'Lift finger 1, so that string 2 is open.'],
    ['E', 'Em', 'Lift finger 1, so that string 3 is open.'],
    ['D', 'Dsus2', 'Lift finger 2, so that string 1 is open.'],
    ['Em', 'Em7', 'Lift finger 3, so that string 4 is open.'],
  ],
  piano: [
    ['C', 'Cm', 'Press E flat in place of E.'],
    ['F', 'Fm', 'Press A flat in place of A.'],
    ['G', 'Gm', 'Press B flat in place of B.'],
    ['Am', 'A', 'Press C sharp in place of C.'],
  ],
};

const chordPrompt = (instrument: Instrument, chord: string) =>
  instrument === 'guitar'
    ? { shape: shapeOf(chord) }
    : { keys: rightHand(chord).notes.map((note, i) => ({ note, finger: rightHand(chord).fingers[i] })) };

/** How many times each thing is played. Once could be luck. */
const ROUNDS = 2;

export function promptsFor(instrument: Instrument): Prompt[] {
  const notes: Prompt[] =
    instrument === 'guitar'
      ? frets.map(([string, fret]) => {
          const note = noteAt(string, fret);
          return {
            part: 'notes',
            play: note,
            wanted: note,
            title: note.slice(0, -1),
            how: fret === 0 ? `String ${string}, open` : `String ${string}, fret ${fret}`,
            place: { string, fret, finger: fret || undefined },
          };
        })
      : pianoNotes.map((note) => ({
          part: 'notes',
          play: note,
          wanted: note,
          title: note.slice(0, -1),
          how: note === 'C4' ? 'Middle C' : midi(note) < 60 ? 'Below middle C' : undefined,
          keys: [{ note }],
        }));
  const right = chords[instrument].map<Prompt>((chord) => ({
    part: 'chords',
    play: chord,
    wanted: chord,
    title: chord,
    how: instrument === 'guitar' ? 'Strum once, and let it ring' : 'Press all the keys together',
    ...chordPrompt(instrument, chord),
  }));
  const wrong = slips[instrument].map<Prompt>(([wanted, play, how]) => ({
    part: 'slips',
    play,
    wanted,
    title: `${wanted}, but wrong`,
    how,
    ...chordPrompt(instrument, play),
  }));
  const twice = (prompts: Prompt[]) => Array.from({ length: ROUNDS }, () => prompts).flat();
  return [...twice(notes), ...twice(right), ...twice(wrong)];
}

/** What the app would tell a student who should have played `wanted`. */
export function verdictFor(wanted: string, { pitch, strengths }: Heard): Verdict {
  if (strengths) return fitChord(strengths, parseChord(wanted).notes).verdict;
  if (pitch === null || pitch === undefined) return 'not sure';
  return Math.abs(pitch - midi(wanted)) < 0.5 ? 'matched' : 'try again';
}

export interface Tally {
  part: PartId;
  played: number;
  /** For the first two parts, "matched" is the right answer. With a finger wrong, it is a mistake. */
  matched: number;
  unsure: number;
  missed: number;
  /** How often the same sounds would also have passed for something else. */
  fooled: number;
  checks: number;
}

/** Near misses of a note: the frets beside it, and the same note an octave away. */
const nearNotes = (note: string) => [-12, -2, -1, 1, 2, 12].map((step) => noteFromMidi(midi(note) + step));

export function tally(results: readonly Result[], part: PartId, instrument: Instrument): Tally {
  const own = results.filter((result) => result.part === part);
  const count = (verdict: Verdict) => own.filter(({ wanted, heard }) => verdictFor(wanted, heard) === verdict).length;
  const others = own.flatMap(({ play, heard }) => {
    if (part === 'slips') return [];
    const wrong = part === 'notes' ? nearNotes(play) : chords[instrument].filter((chord) => chord !== play);
    return wrong.map((wanted) => verdictFor(wanted, heard));
  });
  return {
    part,
    played: own.length,
    matched: count('matched'),
    unsure: count('not sure'),
    missed: count('try again'),
    fooled: others.filter((verdict) => verdict === 'matched').length,
    checks: others.length,
  };
}

const round = (number: number, places: number) => Number(number.toFixed(places));

/** Everything that was measured, as text to send. One line for each sound. */
export function report(results: readonly Result[], instrument: Instrument, sampleRate: number): string {
  const lines = results.map(({ part, play, wanted, heard }) =>
    JSON.stringify({
      part,
      play,
      ...(wanted !== play && { wanted }),
      says: verdictFor(wanted, heard),
      level: round(heard.level, 4),
      ...(heard.pitch !== undefined && { pitch: heard.pitch === null ? null : round(heard.pitch, 2) }),
      // Whole numbers up to 99 are exact enough, and short.
      ...(heard.strengths && { strengths: heard.strengths.map((strength) => Math.round(strength * 99)).join(' ') }),
    }),
  );
  return [JSON.stringify({ trial: 'listening', version: 1, instrument, sampleRate }), ...lines].join('\n');
}
