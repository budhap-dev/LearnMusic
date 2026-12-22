import { describe, expect, it } from 'vitest';
import type { Tune } from '../../../content/schema.ts';
import { parts } from './parts.ts';
import { ticksPerBeat, toTex, writtenLength } from './tex.ts';

const tune: Tune = {
  id: 'test',
  title: 'Test',
  rights: { basis: 'original-exercise', source: 'Written for this test.' },
  beatsPerBar: 3,
  notes: [
    { note: null, length: 2 },
    { note: 'E4', length: 1, guitar: { string: 1, fret: 0 }, pianoFinger: 1 },
    { note: 'F#4', length: 1.5, guitar: { string: 1, fret: 2 }, pianoFinger: 2 },
    { note: 'G4', length: 0.5, guitar: { string: 1, fret: 3 }, pianoFinger: 3 },
    { note: 'B3', length: 1, guitar: { string: 2, fret: 0 }, pianoFinger: 1 },
  ],
};
const score = { tune, songKey: 'E minor', timeSignature: '3/4' };

describe('toTex', () => {
  it('writes strings and frets for guitar', () => {
    const lines = toTex({ ...score, instrument: 'guitar' }).split('\n');
    expect(lines).toContain('\\staff {score tabs}');
    expect(lines).toContain('\\ts 3 4 \\ks Eminor');
    expect(lines.at(-1)).toBe('r.2 0.1.4 | 2.1.4{d} 3.1.8 0.2.4');
  });

  it('writes note names for piano, at the octave they sound', () => {
    const lines = toTex({ ...score, instrument: 'piano' }).split('\n');
    expect(lines).toContain('\\tuning piano \\displaytranspose 0');
    expect(lines.at(-1)).toBe('r.2 E4.4 | F#4.4{d} G4.8 B3.4');
  });

  it('puts the left hand on a bass staff below', () => {
    const left = [{ note: 'E3', length: 3, finger: 1 }, { note: null, length: 1 }, { note: 'B2', length: 2, finger: 4 }];
    const lines = toTex({ ...score, tune: { ...tune, left }, instrument: 'piano' }).split('\n');
    expect(lines.filter((line) => line === '\\staff {score}')).toHaveLength(2);
    expect(lines).toContain('\\clef F4');
    expect(lines.at(-1)).toBe('E3.2{d} | r.4 B2.2');
    // Guitar has no left hand.
    expect(toTex({ ...score, tune: { ...tune, left }, instrument: 'guitar' })).not.toContain('clef');
  });
});

it('counts an eighth note as one beat in 6/8', () => {
  expect(writtenLength(1, '6/8')).toBe('8');
  expect(writtenLength(3, '6/8')).toBe('4{d}');
  expect(writtenLength(1, '3/4')).toBe('4');
  expect(writtenLength(2.5, '4/4')).toBeUndefined();
  expect([ticksPerBeat('4/4'), ticksPerBeat('6/8')]).toEqual([960, 480]);
});

it('splits a tune into four bars at a time', () => {
  const bars = (count: number): Tune => ({
    ...tune,
    notes: Array.from({ length: count }, () => ({ note: 'E4', length: 3 })),
  });
  expect(parts(bars(2))).toEqual([[1, 2]]);
  expect(parts(bars(8))).toEqual([[1, 4], [5, 8]]);
  expect(parts(bars(9))).toEqual([[1, 4], [5, 9]]);
});
