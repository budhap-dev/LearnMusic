import { describe, expect, it } from 'vitest';
import { nearestString, stringsPassed } from './pluck.ts';

/** Strings 6 to 1, ten apart. */
const places = [6, 5, 4, 3, 2, 1].map((string, i) => ({ string, across: 10 + i * 10 }));

describe('stringsPassed', () => {
  it('gives the strings in the order the finger meets them', () => {
    expect(stringsPassed(places, 5, 65)).toEqual([6, 5, 4, 3, 2, 1]);
    expect(stringsPassed(places, 65, 5)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('gives each string once when the finger moves in small steps', () => {
    const steps = Array.from({ length: 13 }, (_, i) => i * 5);
    expect(steps.slice(1).flatMap((to, i) => stringsPassed(places, steps[i]!, to))).toEqual([6, 5, 4, 3, 2, 1]);
  });

  it('gives nothing between two strings', () => {
    expect(stringsPassed(places, 12, 18)).toEqual([]);
  });
});

it('finds the nearest string', () => {
  expect(nearestString(places, 0)).toBe(6);
  expect(nearestString(places, 33)).toBe(4);
  expect(nearestString(places, 99)).toBe(1);
});
