import { describe, expect, it } from 'vitest';
import type { GuitarShape, LearningPath, Lesson, PianoVoicing, Tune } from '../content/schema.ts';
import { song } from '../content/schema.ts';
import {
  checkGuitarShape,
  checkLessons,
  checkPianoVoicing,
  checkSong,
  checkTune,
  checkUnique,
} from './checks.ts';

const c: GuitarShape = {
  chord: 'C',
  frets: ['x', 3, 2, 0, 1, 0],
  fingers: [0, 3, 2, 0, 1, 0],
  level: 2,
};
const pianoC: PianoVoicing = {
  chord: 'C',
  hand: 'right',
  notes: ['C4', 'E4', 'G4'],
  fingers: [1, 3, 5],
  inversion: 0,
  level: 2,
};

describe('checkGuitarShape', () => {
  it('accepts a correct shape', () => expect(checkGuitarShape(c)).toEqual([]));

  it('accepts one finger across a barre', () => {
    const f: GuitarShape = {
      chord: 'F',
      frets: [1, 3, 3, 2, 1, 1],
      fingers: [1, 3, 4, 2, 1, 1],
      barre: { fret: 1, from: 6, to: 1 },
      level: 4,
    };
    expect(checkGuitarShape(f)).toEqual([]);
  });

  it('lets a seventh chord leave out its fifth, and a slash chord add its bass', () => {
    const c7: GuitarShape = { chord: 'C7', frets: ['x', 3, 2, 3, 1, 0], fingers: [0, 3, 2, 4, 1, 0], level: 4 };
    expect(checkGuitarShape(c7)).toEqual([]);
    expect(checkGuitarShape({ ...c7, frets: ['x', 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] })).toHaveLength(1);
    const overG: GuitarShape = { chord: 'Am/G', frets: [3, 0, 2, 2, 1, 0], fingers: [4, 0, 2, 3, 1, 0], level: 4 };
    expect(checkGuitarShape(overG)).toEqual([]);
  });

  it('finds a wrong note, a wrong bass note and a misplaced finger', () => {
    expect(checkGuitarShape({ ...c, frets: ['x', 3, 2, 0, 1, 1] })).toContainEqual(
      expect.stringContaining('needs C E G'),
    );
    expect(checkGuitarShape({ ...c, frets: [0, 3, 2, 0, 1, 0] })).toContainEqual(
      expect.stringContaining('lowest string'),
    );
    expect(checkGuitarShape({ ...c, fingers: [0, 3, 3, 0, 1, 0] })).toContainEqual(
      expect.stringContaining('two places'),
    );
    expect(checkGuitarShape({ ...c, fingers: [0, 3, 2, 4, 1, 0] })).toContainEqual(
      expect.stringContaining('string 3'),
    );
  });
});

describe('checkPianoVoicing', () => {
  it('accepts a correct voicing', () => expect(checkPianoVoicing(pianoC)).toEqual([]));

  it('finds a wrong inversion, crossed fingers and a missing finger', () => {
    expect(checkPianoVoicing({ ...pianoC, inversion: 1 })).toHaveLength(1);
    expect(checkPianoVoicing({ ...pianoC, hand: 'left' })).toEqual(['C: fingers cross over']);
    expect(checkPianoVoicing({ ...pianoC, fingers: [1, 5] })).toHaveLength(1);
  });
});

it('finds repeated names', () => {
  expect(checkUnique(['G', 'C', 'G'], 'Chord')).toEqual(['Chord "G" appears twice']);
});

const tune: Tune = {
  id: 'test',
  title: 'Test',
  rights: { basis: 'original-exercise', source: 'Test' },
  beatsPerBar: 4,
  notes: [
    { note: 'E4', length: 2, guitar: { string: 1, fret: 0 } },
    { note: 'F4', length: 2, guitar: { string: 1, fret: 1, finger: 1 } },
  ],
};

describe('checkTune', () => {
  it('accepts full bars and correct places', () => expect(checkTune(tune)).toEqual([]));

  it('finds a wrong fret, an unfinished bar and a note across a bar line', () => {
    const [e, f] = tune.notes as [Tune['notes'][number], Tune['notes'][number]];
    expect(checkTune({ ...tune, notes: [e, { ...f, guitar: { string: 1, fret: 2 } }] })[0]).toContain('sounds F#4');
    expect(checkTune({ ...tune, notes: [e] })[0]).toContain('not full');
    expect(checkTune({ ...tune, notes: [e, { ...f, length: 6 }] })[0]).toContain('bar line');
  });

  it('checks the left hand against the right', () => {
    const c3 = { note: 'C3', length: 4, finger: 5 };
    expect(checkTune({ ...tune, left: [c3] })).toEqual([]);
    expect(checkTune({ ...tune, left: [{ ...c3, length: 2 }] }).join()).toContain('not as long');
    expect(checkTune({ ...tune, left: [{ note: 'C3', length: 4 }] })[0]).toContain('needs a finger');
    expect(checkTune({ ...tune, left: [{ ...c3, note: 'G4' }] })[0]).toContain('too far');
  });
});

describe('checkLessons', () => {
  const step = (show: Lesson['steps'][number]['show']) => ({
    phase: 'see' as const,
    title: 'Step',
    text: 'Text',
    show,
  });
  const lesson: Lesson = {
    id: 'guitar-1-01',
    instrument: 'guitar',
    stage: 1,
    title: 'Lesson',
    summary: 'Summary',
    teaches: ['chord:C'],
    steps: [step({ type: 'chord', chord: 'C', hand: 'right', inversion: 0 })],
  };
  const path: LearningPath = {
    instrument: 'guitar',
    stages: ([1, 2, 3, 4, 5] as const).map((stage) => ({
      stage,
      title: 'Stage',
      goal: 'Goal',
      lessons: stage === 1 ? ['guitar-1-01'] : [],
      check: ['Check'],
    })),
  };
  const library = { lessons: [lesson], paths: [path], tunes: [tune], songs: [], guitarShapes: [c], pianoVoicings: [pianoC] };
  const withStep = (show: Lesson['steps'][number]['show']) =>
    checkLessons({ ...library, lessons: [{ ...lesson, steps: [step(show)] }] });

  it('accepts lessons that refer to real things', () => expect(checkLessons(library)).toEqual([]));

  it('finds missing lessons, chords, tunes, bars, fingerings and keys', () => {
    expect(checkLessons({ ...library, lessons: [] })).toHaveLength(1);
    expect(withStep({ type: 'chord', chord: 'B7', hand: 'right', inversion: 0 })).toHaveLength(1);
    expect(withStep({ type: 'play-tune', tune: 'missing', hands: 'right', bpm: 60 })).toHaveLength(1);
    expect(withStep({ type: 'play-song', rhythm: 'hold', song: 'missing' })).toHaveLength(1);
    expect(withStep({ type: 'play-tune', tune: 'test', hands: 'right', bars: [1, 2], bpm: 60 })).toHaveLength(1);
    expect(
      withStep({ type: 'find-keys', from: 'C4', to: 'G4', notes: ['C4', 'A4'], ask: 'name', clef: 'treble' }),
    ).toHaveLength(1);
  });

  it('lets only a piano play chords with two hands', () => {
    const both = { type: 'play-chords' as const, chords: ['C'], rhythm: 'hold' as const, quietBars: [], beatsPerBar: 4 as const, capo: 0, bpm: 60 };
    expect(withStep({ ...both, hand: 'both' })[0]).toContain('two hands');
    expect(withStep({ ...both, hand: 'right' })).toEqual([]);
  });
});

describe('checkSong', () => {
  // Invented for this test. Not a real song.
  const chart = {
    id: 'test-song',
    title: 'Test Song',
    artist: 'Nobody',
    kind: 'chord-chart' as const,
    status: 'draft' as const,
    toVerify: ['bpm'],
    key: 'E major',
    timeSignature: '4/4' as const,
    bpm: null,
    links: { recording: null, sheetMusic: null },
    guitar: {
      stage: 4 as const,
      capo: 2,
      shapesKey: 'D major',
      requires: ['chord:D', 'chord:Bm7', 'technique:capo'],
      easier: { Bm: 'Bm7' },
    },
    piano: {
      stage: 3 as const,
      easyKey: 'C major',
      keyboardTranspose: 4,
      requires: ['chord:C', 'chord:Am'],
    },
    progressions: { main: ['E', 'C#m'] },
    sections: [],
    rights: { basis: 'chords-and-structure-only' as const },
  };

  it('accepts a song whose capo, keys and chords agree', () => {
    expect(checkSong(chart, [])).toEqual([]);
    expect(song.safeParse(chart).success).toBe(true);
  });

  it('links only to secure web pages', () => {
    const linkTo = (recording: string) => song.safeParse({ ...chart, links: { ...chart.links, recording } }).success;
    expect(linkTo('https://example.com/song')).toBe(true);
    expect(linkTo('http://example.com/song')).toBe(false);
    expect(linkTo('javascript:alert(1)')).toBe(false);
  });

  it('finds a wrong capo, a wrong transpose and a missing chord', () => {
    expect(checkSong({ ...chart, guitar: { ...chart.guitar, shapesKey: 'C major' } }, [])[0]).toContain('D major');
    expect(checkSong({ ...chart, piano: { ...chart.piano, easyKey: 'D major' } }, [])[0]).toContain('C major');
    expect(checkSong({ ...chart, piano: { ...chart.piano, requires: ['chord:C'] } }, [])[0]).toContain('Am');
  });

  it('lets only our own songs start with a rhythm, and only one the student has learned', () => {
    const ours = { ...chart, rights: { basis: 'original' as const }, drums: 'simple' as const };
    const guitar = { ...chart.guitar, rhythm: 'folk' as const };
    expect(checkSong({ ...chart, drums: 'simple' }, [])[0]).toContain('our own');
    expect(checkSong({ ...ours, guitar }, [])[0]).toContain('technique:up-strums');
    const learned = { ...guitar, requires: [...guitar.requires, 'technique:up-strums'] };
    expect(checkSong({ ...ours, guitar: learned }, [])).toEqual([]);
    expect(checkSong({ ...ours, piano: { ...chart.piano, rhythm: 'pick' } }, [])[0]).toContain('for guitar');
  });

  it('keeps a piano melody from middle C up', () => {
    const score = {
      ...chart,
      kind: 'full-score' as const,
      score: 'test',
      guitar: undefined,
      piano: { stage: 1 as const, requires: ['technique:five-finger-position'] },
    };
    const fingered = { ...tune, notes: tune.notes.map((note) => ({ ...note, pianoFinger: 1 })) };
    expect(checkSong(score, [fingered])).toEqual([]);
    const low = { ...fingered, notes: fingered.notes.map((note) => ({ ...note, note: 'B3' })) };
    expect(checkSong(score, [low])[0]).toContain('below middle C');
    expect(checkSong(score, [{ ...low, pianoOctave: 1 }])).toEqual([]);
  });

  it('does not let an unfinished song be verified', () => {
    expect(checkSong({ ...chart, status: 'verified' }, [])).toHaveLength(4);
    expect(checkSong({ ...chart, toVerify: [] }, [])).toHaveLength(1);
  });

  it.each([
    ['lyrics', { ...chart, lyrics: 'la la la' }],
    ['a melody', { ...chart, melody: ['C4'] }],
    ['words as a section name', { ...chart, sections: [{ label: 'La la la', progression: 'main', bars: 4 }] }],
    ['lyrics inside a section', { ...chart, sections: [{ label: 'Verse', progression: 'main', bars: 4, lyrics: 'la' }] }],
  ])('refuses a chord chart with %s', (_, bad) => {
    expect(song.safeParse(bad).success).toBe(false);
  });
});
