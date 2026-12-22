import { expect, it } from 'vitest';
import type { Tune } from '../../../content/schema.ts';
import { cut, cutLeft, handsOf } from './melody.ts';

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
