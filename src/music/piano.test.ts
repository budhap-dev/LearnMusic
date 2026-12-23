import { expect, it } from 'vitest';
import { pianoVoicings } from '../generated/content.ts';
import { keysFor, leftHand, rightHand } from './piano.ts';

it('builds the same chords as the lessons teach', () => {
  for (const { chord, hand, notes, fingers, inversion } of pianoVoicings) {
    // Songs play chords in root position. Lessons teach the inversions as well.
    if (hand === 'right' && inversion === 0) expect(rightHand(chord)).toEqual({ notes, fingers });
    else if (hand === 'left') expect([leftHand(chord)]).toEqual(notes);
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

it('widens the keys to take in every note, ending on white keys', () => {
  expect(keysFor(['C4', 'E4', 'G4'], 'C4', 'E5')).toEqual(['C4', 'E5']);
  expect(keysFor(['B3', 'D4', 'G4'], 'C4', 'E5')).toEqual(['B3', 'E5']);
  expect(keysFor(['B4', 'D5', 'F#5'], 'C4', 'E5')).toEqual(['C4', 'G5']);
  expect(keysFor(['C#3'], 'D3', 'B3')).toEqual(['C3', 'B3']);
});
