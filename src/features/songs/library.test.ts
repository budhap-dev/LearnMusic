import { describe, expect, it } from 'vitest';
import type { Song } from '../../../content/schema.ts';
import { inWords, lessonFor, search, stillToLearn, type Filters } from './library.ts';

// Invented songs. The filters need more variety than the real library has yet.
const base = {
  status: 'draft' as const,
  toVerify: ['all'],
  key: 'E major',
  timeSignature: '4/4' as const,
  bpm: null,
  links: { recording: null, sheetMusic: null },
};
const chart: Song = {
  ...base,
  id: 'chart',
  title: 'Chart',
  artist: 'Someone',
  kind: 'chord-chart',
  guitar: {
    stage: 4,
    capo: 2,
    shapesKey: 'D major',
    requires: ['chord:D', 'chord:Bm', 'technique:capo'],
    easier: { Bm: 'Bm7' },
  },
  piano: { stage: 3, easyKey: 'C major', keyboardTranspose: 4, requires: ['chord:C', 'chord:Am'] },
  progressions: { main: ['E', 'C#m'] },
  sections: [],
  rights: { basis: 'chords-and-structure-only' },
};
const score: Song = {
  ...base,
  id: 'score',
  title: 'Für Test',
  artist: 'Composer',
  kind: 'full-score',
  score: 'x',
  piano: { stage: 1, requires: ['notes:piano-c'] },
};
const songs = [chart, score];
const teaches = {
  'guitar-2-04': ['chord:D'],
  'guitar-4-01': ['chord:Bm7'],
  'guitar-3-05': ['technique:capo'],
  'piano-2-01': ['chord:C'],
  'piano-2-04': ['chord:Am'],
};

describe('stillToLearn', () => {
  it('lists what finished lessons have not covered', () => {
    expect(stillToLearn(chart, 'piano', new Set(['piano-2-01']), teaches)).toEqual(['chord:Am']);
    expect(stillToLearn(chart, 'piano', new Set(['piano-2-01', 'piano-2-04']), teaches)).toEqual([]);
  });

  it('accepts an easier shape', () => {
    const done = new Set(['guitar-2-04', 'guitar-4-01', 'guitar-3-05']);
    expect(stillToLearn(chart, 'guitar', done, teaches)).toEqual([]);
  });

  it('does not count chords learned on the other instrument', () => {
    expect(stillToLearn(chart, 'piano', new Set(Object.keys(teaches).slice(0, 3)), teaches)).toHaveLength(2);
  });

  it('is null when a song has no part for the instrument', () => {
    expect(stillToLearn(score, 'guitar', new Set(), teaches)).toBeNull();
  });
});

describe('search', () => {
  const all: Filters = { text: '', stage: 0, kind: 'all', readyOnly: false };
  const find = (filters: Partial<Filters>, instrument: 'guitar' | 'piano' = 'piano') =>
    search(songs, { ...all, ...filters }, instrument, (song) => song.id === 'score').map(({ id }) => id);

  it('puts easier songs first and leaves out songs without a part', () => {
    expect(find({})).toEqual(['score', 'chart']);
    expect(find({}, 'guitar')).toEqual(['chart']);
  });

  it('ignores accents, capitals and word order', () => {
    expect(find({ text: 'fur' })).toEqual(['score']);
    expect(find({ text: 'COMPOSER  für' })).toEqual(['score']);
    expect(find({ text: 'nothing' })).toEqual([]);
  });

  it('filters by stage, type and readiness', () => {
    expect(find({ stage: 3 })).toEqual(['chart']);
    expect(find({ kind: 'full-score' })).toEqual(['score']);
    expect(find({ readyOnly: true })).toEqual(['score']);
  });
});

it('names requirements and finds their lesson', () => {
  expect(inWords('chord:Am')).toBe('Am chord');
  expect(inWords('technique:capo')).toBe('Using a capo');
  expect(lessonFor('chord:Am', 'piano', teaches)).toBe('piano-2-04');
  expect(lessonFor('chord:Am', 'guitar', teaches)).toBeUndefined();
});
