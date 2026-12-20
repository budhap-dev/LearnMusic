import { describe, expect, it } from 'vitest';
import { addTap, backInTime, beatAt, follow, tempoOf } from './follow.ts';

const tapAll = (times: number[]) => times.reduce<number[]>(addTap, []);
/** Taps at a speed, each a little early or late. */
const at = (bpm: number, late: number[]) => late.map((by, i) => 10 + (i * 60) / bpm + by);

describe('tapping the beat', () => {
  it('needs four taps', () => {
    expect(tempoOf(tapAll(at(90, [0, 0, 0])))).toBeNull();
    expect(tempoOf(tapAll(at(90, [0, 0, 0, 0])))).toBeCloseTo(90);
  });

  it('finds speeds with fractions, and from uneven hands', () => {
    expect(tempoOf(tapAll(at(86.7, [0, 0, 0, 0, 0])))).toBeCloseTo(86.7);
    const speed = tempoOf(tapAll(at(100, [0.02, -0.02, 0.01, -0.01, 0.02, 0, -0.02, 0.01])))!;
    expect(Math.abs(speed - 100)).toBeLessThan(1);
  });

  it('starts again after a missed beat, a break or a double tap', () => {
    expect(tapAll([0, 0.5, 1, 2])).toEqual([2]);
    expect(tapAll([0, 0.5, 1, 9, 9.5])).toEqual([9, 9.5]);
    expect(tapAll([0, 0.5, 1, 1.05])).toEqual([1.05]);
  });

  it('accepts the slowest and fastest speeds, and nothing outside them', () => {
    expect(tempoOf(tapAll([0, 2, 4, 6]))).toBeCloseTo(30);
    expect(tempoOf(tapAll([0, 0.28, 0.56, 0.84]))).toBeCloseTo(214, 0);
    expect(tapAll([0, 3])).toEqual([3]);
  });
});

describe('following', () => {
  it('starts at the first beat and goes round', () => {
    const start = follow(5, 120);
    expect(beatAt(start, 5, 12)).toBe(0);
    expect(beatAt(start, 6, 12)).toBe(2);
    expect(beatAt(start, 12, 12)).toBe(2);
  });

  it('moves to the nearest bar, forwards or back', () => {
    const start = follow(0, 60);
    expect(beatAt(backInTime(start, 9, 4), 9, 16)).toBe(8); // It ran ahead.
    expect(beatAt(backInTime(start, 7, 4), 7, 16)).toBe(8); // It was behind.
    expect(beatAt(backInTime(start, 1, 4), 1, 16)).toBe(0); // The first beat, tapped again.
  });

  it('keeps the speed after a few bars, and corrects it after four', () => {
    const start = follow(0, 60);
    const early = backInTime(start, 8.2, 4);
    expect(early.bpm).toBe(60);
    // The first tap still counts, so many short gaps add up to one long one.
    expect(backInTime(early, 16.4, 4).bpm).toBeCloseTo((16 * 60) / 16.4);
  });

  it('stays in time by itself once the speed is right', () => {
    const real = 73.4;
    const bar = (number: number) => (number * 4 * 60) / real;
    const first = follow(0, 73);
    const second = backInTime(first, bar(8), 4);
    expect(second.bpm).toBeCloseTo(real);
    expect(beatAt(second, bar(40), 16)).toBeCloseTo(0);
  });

  it('does not take a wrong tap for a new speed', () => {
    const wrong = backInTime(follow(0, 60), 17.9, 4);
    expect(wrong).toMatchObject({ beat: 16, bpm: 60 });
  });
});
