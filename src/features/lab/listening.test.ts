import { describe, expect, it } from 'vitest';
import { parseChord } from '../../music/chords.ts';
import { noteAt, shapeNotes } from '../../music/guitar.ts';
import { LOWEST_NOTE, NOTES } from '../../music/hearing.ts';
import { chroma, midi } from '../../music/notes.ts';
import { promptsFor, report, tally, verdictFor, type Result } from './listening.ts';

const note = (play: string, pitch: number | null): Result => ({ part: 'notes', play, wanted: play, heard: { level: 0.1, pitch } });
/** A perfect sound: only the notes of the chord. */
const strengths = (chord: string) =>
  Array.from({ length: NOTES }, (_, i) =>
    parseChord(chord).notes.map(chroma).includes((LOWEST_NOTE + i) % 12) ? 1 : 0,
  );
const chord = (play: string, wanted = play): Result => ({
  part: wanted === play ? 'chords' : 'slips',
  play,
  wanted,
  heard: { level: 0.1, strengths: strengths(play) },
});

it('shows a picture that sounds what each prompt says', () => {
  for (const { part, play, place, shape } of promptsFor('guitar')) {
    if (part === 'notes') expect(noteAt(place!.string, place!.fret)).toBe(play);
    else expect(new Set(shapeNotes(shape!.frets).map(chroma))).toEqual(new Set(parseChord(play).notes.map(chroma)));
  }
  for (const { keys } of promptsFor('piano')) expect(keys!.length).toBeGreaterThan(0);
});

describe('counting', () => {
  it('accepts a note within half a fret, and says so when it did not hear one', () => {
    expect(verdictFor('C4', { level: 1, pitch: 60.3 })).toBe('matched');
    expect(verdictFor('C4', { level: 1, pitch: 61 })).toBe('try again');
    expect(verdictFor('C4', { level: 1, pitch: 72 })).toBe('not sure');
    expect(verdictFor('C4', { level: 1, pitch: null })).toBe('not sure');
  });

  it('counts right answers, and how often another note would have passed', () => {
    // The second is heard an octave too high, so it would pass for the wrong E.
    const results = [note('E4', midi('E4')), note('E3', midi('E4')), note('G3', null), note('A3', midi('A#3'))];
    expect(tally(results, 'notes', 'guitar')).toMatchObject({ played: 4, matched: 1, unsure: 2, missed: 1, fooled: 2, checks: 24 });
  });

  it('counts chords, and wrong fingers apart from them', () => {
    const results = [chord('G'), chord('Am'), chord('Em', 'E')];
    expect(tally(results, 'chords', 'guitar')).toMatchObject({ played: 2, matched: 2, fooled: 0, checks: 14 });
    expect(tally(results, 'slips', 'guitar')).toMatchObject({ played: 1, matched: 0, missed: 1, checks: 0 });
  });
});

it('writes one line of numbers for each sound', () => {
  const lines = report([note('E4', 64.126), chord('Em', 'E')], 'guitar', 48000).split('\n').map((line) => JSON.parse(line) as unknown);
  expect(lines[0]).toMatchObject({ trial: 'listening', instrument: 'guitar', sampleRate: 48000 });
  expect(lines[1]).toEqual({ part: 'notes', play: 'E4', says: 'matched', level: 0.1, pitch: 64.13 });
  expect(lines[2]).toMatchObject({ play: 'Em', wanted: 'E', says: 'try again' });
  expect((lines[2] as { strengths: string }).strengths.split(' ')).toHaveLength(NOTES);
});
