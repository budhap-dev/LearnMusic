import { expect, it } from 'vitest';
import { pianoVoicings } from '../generated/content.ts';
import { leftHand, rightHand } from './piano.ts';

it('builds the same chords as the lessons teach', () => {
  for (const { chord, hand, notes, fingers } of pianoVoicings) {
    if (hand === 'right') expect(rightHand(chord)).toEqual({ notes, fingers });
    else expect([leftHand(chord)]).toEqual(notes);
  }
});

it.each([
  ['B', ['B4', 'D#5', 'F#5']],
  ['C#m', ['C#4', 'E4', 'G#4']],
  ['Ab', ['Ab4', 'C5', 'Eb5']],
  ['Bm7', ['B4', 'D5', 'F#5', 'A5']],
  ['C/E', ['C4', 'E4', 'G4']],
])('places %s in the right hand', (chord, notes) => {
  expect(rightHand(chord).notes).toEqual(notes);
});

it('plays the bass note of a slash chord in the left hand', () => {
  expect(leftHand('C/E')).toBe('E3');
  expect(leftHand('D/F#')).toBe('F#3');
  expect(leftHand('Bb')).toBe('Bb3');
});
