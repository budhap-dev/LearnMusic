import { expect, it } from 'vitest';
import { eventAt, trackLength } from './track.ts';

const events = [
  { beat: 0, length: 1.5, notes: ['E4'] },
  { beat: 1.5, length: 0.5, notes: ['D4'] },
  { beat: 3, length: 2, notes: ['D4'] },
];

it('rounds the length up to whole bars', () => {
  expect(trackLength({ instrument: 'piano', beatsPerBar: 4, events })).toBe(8);
  expect(trackLength({ instrument: 'piano', beatsPerBar: 3, events })).toBe(6);
  expect(trackLength({ instrument: 'piano', beatsPerBar: 4, events: [] })).toBe(0);
});

it('does not add a bar when triplets add up to slightly more', () => {
  const third = { beat: 4 - 1 / 3, length: 1 / 3 + 1e-9, notes: ['C4'] };
  expect(trackLength({ instrument: 'piano', beatsPerBar: 4, events: [third] })).toBe(4);
});

it('finds the event sounding at a beat', () => {
  expect([-1, 0, 1.49, 1.5, 2.5, 3, 4.9, 5].map((beat) => eventAt(events, beat))).toEqual([
    -1, 0, 0, 1, -1, 2, 2, -1,
  ]);
  expect(eventAt(events, 1.4999999)).toBe(1);
});
