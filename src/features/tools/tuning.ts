import { openString } from '../../music/guitar.ts';
import { frequency } from '../../music/notes.ts';
import { centsFrom, nearestString } from '../../music/pitch.ts';

/** Close enough that nobody can hear the difference. */
export const IN_TUNE = 5;

export interface Reading {
  string: number;
  /** Below 0 is too low and above 0 too high. 100 cents is one fret. */
  cents: number;
}

/** The middle one of a few numbers, which ignores a single wrong one. */
const middle = (numbers: number[]) => [...numbers].sort((a, b) => a - b)[Math.floor(numbers.length / 2)]!;

/**
 * Turns the last few frequencies heard into something steady to show. `chosen` is the string
 * the student picked, or null to use the nearest one.
 */
export function readingOf(recent: number[], chosen: number | null): Reading | null {
  if (recent.length < 3) return null;
  const heard = middle(recent);
  const string = chosen ?? nearestString(heard);
  return { string, cents: Math.round(centsFrom(heard, frequency(openString(string)))) };
}

export type Verdict = 'in tune' | 'low' | 'high' | 'far too low' | 'far too high';

export function verdictOf(cents: number): Verdict {
  if (Math.abs(cents) <= IN_TUNE) return 'in tune';
  if (cents < 0) return cents < -100 ? 'far too low' : 'low';
  return cents > 100 ? 'far too high' : 'high';
}

export const advice: Record<Verdict, string> = {
  'in tune': 'In tune!',
  low: 'Too low: tighten the string',
  high: 'Too high: loosen the string',
  'far too low': 'Far too low: check the string, then tighten slowly',
  'far too high': 'Far too high: check the string, then loosen it',
};
