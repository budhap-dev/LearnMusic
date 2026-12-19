import { describe, expect, it } from 'vitest';
import { guitarShapes } from '../generated/content.ts';
import { pickedString, pickingSteps } from './picking.ts';

describe('picking', () => {
  it('fits three, four and six beats', () => {
    for (const id of ['pick', 'pick-flow', 'pick-pinch'] as const) {
      for (const beats of [3, 4, 6]) expect(pickingSteps(id, beats).length % beats).toBe(0);
    }
  });

  it('gives the thumb the lowest string of the chord', () => {
    expect(pickedString('p', [3, 2, 0, 0, 0, 3])).toBe(6);
    expect(pickedString('p', ['x', 3, 2, 0, 1, 0])).toBe(5);
    expect(pickedString('p', ['x', 'x', 0, 2, 3, 2])).toBe(4);
  });

  it('never plucks a muted string, in any shape', () => {
    for (const { frets } of guitarShapes) {
      for (const finger of ['p', 'i', 'm', 'a'] as const) {
        expect(frets[6 - pickedString(finger, frets)]).not.toBe('x');
      }
    }
  });
});
