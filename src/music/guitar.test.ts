import { describe, expect, it } from 'vitest';
import { noteAt, openString, shapeNotes } from './guitar.ts';

describe('guitar strings', () => {
  it('counts string 6 as the lowest', () => {
    expect(openString(6)).toBe('E2');
    expect(openString(1)).toBe('E4');
    expect(() => openString(7)).toThrow();
  });

  it('finds the note at a fret', () => {
    expect(noteAt(1, 0)).toBe('E4');
    expect(noteAt(1, 3)).toBe('G4');
    expect(noteAt(2, 1)).toBe('C4');
    expect(noteAt(6, 5)).toBe(noteAt(5, 0));
  });

  it('lists the notes of a shape and leaves out muted strings', () => {
    expect(shapeNotes(['x', 3, 2, 0, 1, 0])).toEqual(['C3', 'E3', 'G3', 'C4', 'E4']);
  });
});
