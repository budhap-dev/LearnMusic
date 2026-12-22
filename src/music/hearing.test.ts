import { describe, expect, it } from 'vitest';
import { pianoNote, pluckedString } from '../audio/tones.ts';
import { guitarShapes } from '../generated/content.ts';
import { parseChord } from './chords.ts';
import { shapeNotes } from './guitar.ts';
import { CHORD_SAMPLES, fitChord, LOWEST_NOTE, noteVerdict, NOTES, strengthsOf, triedOnGuitar } from './hearing.ts';
import { frequency, midi } from './notes.ts';
import { rightHand } from './piano.ts';

const RATE = 48000;
const chords = ['Em', 'G', 'C', 'D', 'A', 'E', 'Am', 'Dm', 'F', 'Bm'];
const notesOf = (chord: string) => parseChord(chord).notes;

/** A chord a moment after it was played, with each string a little out of tune. */
function hear(notes: string[], tone: typeof pluckedString): number[] {
  const from = Math.floor(0.11 * RATE);
  const sound = new Float32Array(CHORD_SAMPLES);
  notes.forEach((note, string) => {
    const cents = ((string * 7) % 11) - 5;
    const one = tone(frequency(note) * 2 ** (cents / 1200), RATE, 0.5);
    for (let i = 0; i < sound.length; i++) sound[i]! += one[from + i] ?? 0;
  });
  return strengthsOf(sound, RATE)!;
}
const guitar = (chord: string) => hear(shapeNotes(guitarShapes.filter((shape) => shape.chord === chord).at(-1)!.frets), pluckedString);

describe('hearing a chord', () => {
  it.each([
    ['guitar', guitar],
    ['piano', (chord: string) => hear(rightHand(chord).notes, pianoNote)],
  ] as const)('knows each chord on a %s from all the others', (_, play) => {
    for (const played of chords) {
      const strengths = play(played);
      for (const wanted of chords) {
        const { verdict } = fitChord(strengths, notesOf(wanted));
        expect(verdict === 'matched', `${played} played, ${wanted} wanted`).toBe(played === wanted);
      }
    }
  });

  it('gives one strength for each note, the strongest being 1', () => {
    const strengths = hear(['A3'], pianoNote);
    expect(strengths).toHaveLength(NOTES);
    expect(strengths.indexOf(1)).toBe(midi('A3') - LOWEST_NOTE);
  });

  it('hears nothing in silence', () => expect(strengthsOf(new Float32Array(CHORD_SAMPLES), RATE)).toBeNull());
});

describe('hearing a note', () => {
  it('accepts a note within half a fret', () => {
    expect(noteVerdict('C4', 60.3)).toBe('matched');
    expect(noteVerdict('C4', 59.6)).toBe('matched');
    expect(noteVerdict('C4', 61)).toBe('try again');
    expect(noteVerdict('C4', 58.9)).toBe('try again');
  });

  it('is not sure when it heard nothing clear, or the note whole octaves out', () => {
    expect(noteVerdict('C4', null)).toBe('not sure');
    expect(noteVerdict('C4', undefined)).toBe('not sure');
    // In the trial, open string 1 was heard as E2.
    expect(noteVerdict('E4', 39.92)).toBe('not sure');
    expect(noteVerdict('C4', 72.2)).toBe('not sure');
    expect(noteVerdict('C4', 73)).toBe('try again');
  });

  it('knows which notes the trial on a guitar covered', () => {
    expect(['E2', 'C4', 'G4'].every(triedOnGuitar)).toBe(true);
    expect(['D#2', 'G#4', 'E5'].some(triedOnGuitar)).toBe(false);
  });
});
