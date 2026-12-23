import { expect, it } from 'vitest';
import type { Tune } from '../../../content/schema.ts';
import { cut, cutLeft, forPiano, handsOf } from './melody.ts';

const tune: Tune = {
  id: 'test',
  title: 'Test',
  rights: { basis: 'original-exercise', source: 'Written for this test.' },
  beatsPerBar: 2,
  notes: [
    { note: 'E4', length: 1, pianoFinger: 3 },
    { note: null, length: 1 },
    { note: 'D4', length: 2, pianoFinger: 2 },
  ],
  left: [
    { note: 'C3', length: 2, finger: 5 },
    { note: 'G3', length: 2, finger: 1 },
  ],
};

it('cuts each hand to the chosen bars, from beat 0', () => {
  expect(cut(tune).map(({ note, beat }) => [note, beat])).toEqual([['E4', 0], ['D4', 2]]);
  expect(cutLeft(tune, [2, 2])).toEqual([{ note: 'G3', beat: 0, length: 2, finger: 1 }]);
});

it('offers both hands only when a tune has a left hand', () => {
  expect(handsOf(tune)).toEqual(['both', 'right', 'left']);
  expect(handsOf({ ...tune, left: undefined })).toEqual(['right']);
  expect(cutLeft({ ...tune, left: undefined })).toEqual([]);
});

it('plays a melody an octave higher on piano when the tune says so', () => {
  const low: Tune = { ...tune, pianoOctave: 1, notes: [{ note: 'G#3', length: 2 }, { note: null, length: 2 }] };
  expect(forPiano(low).notes.map(({ note }) => note)).toEqual(['G#4', null]);
  // The left hand is already where a piano plays it.
  expect(forPiano(low).left).toBe(tune.left);
  expect(forPiano(tune)).toBe(tune);
});
