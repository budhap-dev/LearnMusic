import { expect, it } from 'vitest';
import { finished, fromTheStart, heard, skip } from './ownPace.ts';

it('moves on only when the note matched', () => {
  const tried = heard(fromTheStart, 'try again');
  expect(tried).toEqual({ at: 0, marks: ['try again'], last: 'try again' });
  const unsure = heard(tried, 'not sure');
  expect(unsure).toEqual({ at: 0, marks: ['not sure'], last: 'not sure' });
  expect(heard(unsure, 'matched')).toEqual({ at: 1, marks: ['matched'], last: 'matched' });
});

it('skips a note, and keeps what was said about it', () => {
  expect(skip(fromTheStart)).toEqual({ at: 1, marks: ['skipped'] });
  expect(skip(heard(fromTheStart, 'try again'))).toEqual({ at: 1, marks: ['try again'] });
});

it('knows when the last note has been played', () => {
  const two = heard(heard(fromTheStart, 'matched'), 'matched');
  expect(finished(two, 3)).toBe(false);
  expect(finished(skip(two), 3)).toBe(true);
});
