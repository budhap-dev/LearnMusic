import { describe, expect, it } from 'vitest';
import { readingOf, verdictOf } from './tuning.ts';

describe('readingOf', () => {
  it('waits for a few matching sounds, and ignores one wrong one', () => {
    expect(readingOf([110, 110], null)).toBeNull();
    expect(readingOf([110, 110, 440, 110, 110], null)).toEqual({ string: 5, cents: 0 });
  });

  it('measures against the string the student chose', () => {
    expect(readingOf([98, 98, 98], null)).toEqual({ string: 5, cents: -200 });
    expect(readingOf([98, 98, 98], 6)).toEqual({ string: 6, cents: 300 });
  });
});

it('says which way to turn', () => {
  expect([-5, 0, 5].map(verdictOf)).toEqual(['in tune', 'in tune', 'in tune']);
  expect([-120, -6, 6, 120].map(verdictOf)).toEqual(['far too low', 'low', 'high', 'far too high']);
});
