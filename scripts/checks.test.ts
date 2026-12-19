import { describe, expect, it } from 'vitest';
import type { GuitarShape, LearningPath, Lesson, PianoVoicing, Tune } from '../content/schema.ts';
import { checkGuitarShape, checkLessons, checkPianoVoicing, checkTune, checkUnique } from './checks.ts';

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
    teaches: ['chord:C'],
    steps: [step({ type: 'chord', chord: 'C', hand: 'right' })],
  };
  const path: LearningPath = {
    instrument: 'guitar',
    stages: ([1, 2, 3, 4, 5] as const).map((stage) => ({
      stage,
      title: 'Stage',
      lessons: stage === 1 ? ['guitar-1-01'] : [],
      check: ['Check'],
    })),
  };
  const library = { lessons: [lesson], paths: [path], tunes: [tune], guitarShapes: [c], pianoVoicings: [pianoC] };
  const withStep = (show: Lesson['steps'][number]['show']) =>
    checkLessons({ ...library, lessons: [{ ...lesson, steps: [step(show)] }] });

  it('accepts lessons that refer to real things', () => expect(checkLessons(library)).toEqual([]));

  it('finds missing lessons, chords, tunes, bars, fingerings and keys', () => {
    expect(checkLessons({ ...library, lessons: [] })).toHaveLength(1);
    expect(withStep({ type: 'chord', chord: 'B7', hand: 'right' })).toHaveLength(1);
    expect(withStep({ type: 'play-tune', tune: 'missing', bpm: 60 })).toHaveLength(1);
    expect(withStep({ type: 'play-tune', tune: 'test', bars: [1, 2], bpm: 60 })).toHaveLength(1);
    expect(
      withStep({ type: 'find-keys', from: 'C4', to: 'G4', notes: ['C4', 'A4'], ask: 'name' }),
    ).toHaveLength(1);
  });
});
