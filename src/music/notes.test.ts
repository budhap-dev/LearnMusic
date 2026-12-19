import { describe, expect, it } from 'vitest';
import { chroma, frequency, isBlackKey, midi, noteFromMidi, pitchClass, soundsSame } from './notes.ts';

describe('notes', () => {
  it.each([
    ['C4', 60],
    ['A4', 69],
    ['F#4', 66],
    ['Gb4', 66],
    ['E2', 40],
  ])('numbers %s as %i', (note, number) => expect(midi(note)).toBe(number));

  it.each(['H4', 'C', ''])('rejects "%s"', (note) => expect(() => midi(note)).toThrow());

  it('treats sharps and flats of the same key as equal', () => {
    expect(chroma('C#')).toBe(chroma('Db'));
    expect(soundsSame('A#3', 'Bb3')).toBe(true);
    expect(soundsSame('C4', 'C5')).toBe(false);
  });

  it('gives standard pitch', () => {
    expect(frequency('A4')).toBe(440);
    expect(frequency('E2')).toBeCloseTo(82.41, 2);
    expect(frequency('C4')).toBeCloseTo(261.63, 2);
  });

  it('names notes with sharps or flats', () => {
    expect(noteFromMidi(70)).toBe('A#4');
    expect(noteFromMidi(70, 'flats')).toBe('Bb4');
    expect(pitchClass('Bb4')).toBe('Bb');
  });

  it('knows the black keys', () => {
    expect(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4'].some(isBlackKey)).toBe(false);
    expect(['C#4', 'Eb4', 'F#4', 'Ab4', 'A#4'].every(isBlackKey)).toBe(true);
  });
});
