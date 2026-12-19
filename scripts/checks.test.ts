import { describe, expect, it } from 'vitest';
import type { GuitarShape, PianoVoicing } from '../content/schema.ts';
import { checkGuitarShape, checkPianoVoicing, checkUnique } from './checks.ts';

const c: GuitarShape = {
  chord: 'C',
  frets: ['x', 3, 2, 0, 1, 0],
  fingers: [0, 3, 2, 0, 1, 0],
  level: 2,
};
const pianoC: PianoVoicing = {
  chord: 'C',
  hand: 'right',
  notes: ['C4', 'E4', 'G4'],
  fingers: [1, 3, 5],
  inversion: 0,
  level: 2,
};

describe('checkGuitarShape', () => {
  it('accepts a correct shape', () => expect(checkGuitarShape(c)).toEqual([]));

  it('accepts one finger across a barre', () => {
    const f: GuitarShape = {
      chord: 'F',
      frets: [1, 3, 3, 2, 1, 1],
      fingers: [1, 3, 4, 2, 1, 1],
      barre: { fret: 1, from: 6, to: 1 },
      level: 4,
    };
    expect(checkGuitarShape(f)).toEqual([]);
  });

  it('finds a wrong note, a wrong bass note and a misplaced finger', () => {
    expect(checkGuitarShape({ ...c, frets: ['x', 3, 2, 0, 1, 1] })).toContainEqual(
      expect.stringContaining('needs C E G'),
    );
    expect(checkGuitarShape({ ...c, frets: [0, 3, 2, 0, 1, 0] })).toContainEqual(
      expect.stringContaining('lowest string'),
    );
    expect(checkGuitarShape({ ...c, fingers: [0, 3, 3, 0, 1, 0] })).toContainEqual(
      expect.stringContaining('two places'),
    );
    expect(checkGuitarShape({ ...c, fingers: [0, 3, 2, 4, 1, 0] })).toContainEqual(
      expect.stringContaining('string 3'),
    );
  });
});

describe('checkPianoVoicing', () => {
  it('accepts a correct voicing', () => expect(checkPianoVoicing(pianoC)).toEqual([]));

  it('finds a wrong inversion, crossed fingers and a missing finger', () => {
    expect(checkPianoVoicing({ ...pianoC, inversion: 1 })).toHaveLength(1);
    expect(checkPianoVoicing({ ...pianoC, hand: 'left' })).toEqual(['C: fingers cross over']);
    expect(checkPianoVoicing({ ...pianoC, fingers: [1, 5] })).toHaveLength(1);
  });
});

it('finds repeated names', () => {
  expect(checkUnique(['G', 'C', 'G'], 'Chord')).toEqual(['Chord "G" appears twice']);
});
