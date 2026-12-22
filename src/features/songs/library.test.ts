import { describe, expect, it } from 'vitest';
import type { Song } from '../../../content/schema.ts';
import { songs as library, teaches as lessons } from '../../generated/songs.ts';
import { chordsIn, grouped, inWords, lessonFor, restToLearn, search, stillToLearn, type Filters } from './library.ts';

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
  const all: Filters = { text: '', stage: 0, kind: 'all' };
  const find = (filters: Partial<Filters>, instrument: 'guitar' | 'piano' = 'piano') =>
    search(songs, { ...all, ...filters }, instrument).map(({ id }) => id);

  it('puts easier songs first and leaves out songs without a part', () => {
    expect(find({})).toEqual(['score', 'chart']);
    expect(find({}, 'guitar')).toEqual(['chart']);
  });

  it('ignores accents, capitals and word order', () => {
    expect(find({ text: 'fur' })).toEqual(['score']);
    expect(find({ text: 'COMPOSER  für' })).toEqual(['score']);
    expect(find({ text: 'nothing' })).toEqual([]);
  });

  it('filters by stage and type', () => {
    expect(find({ stage: 3 })).toEqual(['chart']);
    expect(find({ kind: 'full-score' })).toEqual(['score']);
  });
});

describe('grouped', () => {
  /** The real library, after finishing some lessons. */
  const after = (instrument: 'guitar' | 'piano', done: string[]) =>
    Object.fromEntries(
      grouped(
        search(library, { text: '', stage: 0, kind: 'all' }, instrument),
        instrument,
        (song) => stillToLearn(song, instrument, new Set(done), lessons) ?? [],
      ).map(({ id, songs }) => [id, songs.map((song) => song.id)]),
    );

  it('follows the finished guitar lessons', () => {
    const start = after('guitar', []);
    expect(start.ready).toBeUndefined();
    expect(start.close).toEqual(['ode-to-joy', 'twinkle-twinkle']);
    expect(start.far).toContain('morning-road');

    const strings = Object.keys(lessons).find((id) => lessons[id]!.includes('notes:guitar-strings-1-2'))!;
    const later = after('guitar', [strings, 'guitar-2-02']);
    expect(later.ready).toEqual(['ode-to-joy']);
    expect(later.close).toContain('thinking-out-loud');
    expect(later.far).toContain('yellow');

    const all = after('guitar', Object.keys(lessons));
    expect(Object.keys(all)).toEqual(['ready']);
  });

  it('follows the finished piano lessons, and not the guitar ones', () => {
    const guitarOnly = after('piano', Object.keys(lessons).filter((id) => id.startsWith('guitar-')));
    expect(guitarOnly.ready).toBeUndefined();
    // Twinkle also needs both hands together on piano.
    expect(guitarOnly.close).toEqual(['ode-to-joy', 'twinkle-twinkle']);

    const three = after('piano', ['piano-1-05', 'piano-2-01', 'piano-2-02', 'piano-2-03']);
    expect(three.ready).toEqual(['ode-to-joy', 'yellow']);
    expect(three.close).toContain('photograph');
  });

  it('shows a group only when it has songs', () => {
    expect(grouped([], 'guitar', () => [])).toEqual([]);
  });

  it('names the groups for the instrument', () => {
    const title = (instrument: 'guitar' | 'piano') => grouped([chart], instrument, () => ['a', 'b', 'c'])[0]!.title;
    expect(title('guitar')).toBe('Further along the neck');
    expect(title('piano')).toBe('Further along the keys');
  });
});

describe('what is left to learn', () => {
  it('marks each chord as learned or not, and counts an easier shape', () => {
    const missing = stillToLearn(chart, 'guitar', new Set(['guitar-4-01']), teaches)!;
    expect(chordsIn(chart, 'guitar', missing)).toEqual([
      { name: 'D', learned: false },
      { name: 'Bm', learned: true },
    ]);
    expect(chordsIn(score, 'piano', [])).toEqual([]);
  });

  it('puts everything else in words', () => {
    expect(restToLearn(chart, ['chord:D', 'technique:capo'])).toBe('Also learn: using a capo');
    expect(restToLearn(chart, ['chord:D'])).toBeUndefined();
    expect(restToLearn(score, [])).toBeUndefined();
    expect(restToLearn(score, ['notes:guitar-strings-3-4'])).toBe('Learn the notes on strings 3 and 4');
    expect(restToLearn(score, ['notes:guitar-strings-1-2', 'notes:guitar-strings-3-4', 'notes:guitar-sharps', 'technique:three-beats'])).toBe(
      'Learn the notes on strings 1 to 4, the sharps on strings 3 and 4, and how to count three beats',
    );
  });
});

it('names requirements and finds their lesson', () => {
  expect(inWords('chord:Am')).toBe('Am chord');
  expect(inWords('technique:capo')).toBe('Using a capo');
  expect(lessonFor('chord:Am', 'piano', teaches)).toBe('piano-2-04');
  expect(lessonFor('chord:Am', 'guitar', teaches)).toBeUndefined();
});
