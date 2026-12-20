import { describe, expect, it } from 'vitest';
import type { LearningPath } from '../../../content/schema.ts';
import { paths } from '../../generated/paths.ts';
import { currentStage, ending, inWords, nextStep, pathFor, placeOf, statusOf, stepsIn, stepsOf, stringOf } from './steps.ts';

const stage = (n: 1 | 2 | 3 | 4 | 5, lessons: string[]) => ({ stage: n, title: '', goal: '', lessons, check: [''] });
const path: LearningPath = {
  instrument: 'guitar',
  stages: [stage(1, ['a', 'b']), stage(2, ['c']), stage(3, []), stage(4, []), stage(5, [])],
};
const everything = new Set(stepsOf(path));

describe('path steps', () => {
  it('puts a check after each written stage', () => {
    expect(stepsOf(path)).toEqual(['a', 'b', 'guitar-1-check', 'c', 'guitar-2-check']);
  });

  it('finds the first thing not done, even after skipping ahead', () => {
    expect(nextStep(path, new Set())).toBe('a');
    expect(nextStep(path, new Set(['a', 'c']))).toBe('b');
    expect(nextStep(path, everything)).toBeUndefined();
  });

  it('knows the stage a student is in, and stays on the last written one at the end', () => {
    expect(currentStage(path, new Set(['c'])).stage).toBe(1);
    expect(currentStage(path, new Set(['a', 'b', 'guitar-1-check'])).stage).toBe(2);
    expect(currentStage(path, everything).stage).toBe(2);
  });

  it('finds the page that shows a step', () => {
    expect(placeOf(path, 'b', new Set())).toBe('/');
    expect(placeOf(path, 'c', new Set())).toBe('/stages/2');
  });

  it('says how far a stage has got', () => {
    const [first, second, third] = path.stages;
    expect(statusOf('guitar', first!, new Set())).toBe('2 lessons');
    expect(statusOf('guitar', first!, new Set(['a']))).toBe('1 of 2 done');
    // The lessons are finished, but the check is not.
    expect(statusOf('guitar', first!, new Set(['a', 'b']))).toBe('2 of 2 done');
    expect(statusOf('guitar', second!, everything)).toBe('Done');
    expect(statusOf('guitar', third!, everything)).toBe('Coming later');
  });
});

describe('the end of a stage', () => {
  const [first, second] = path.stages;
  const full: LearningPath = { ...path, stages: path.stages.map((item) => ({ ...item, lessons: [`x${item.stage}`] })) };

  it('leads to the next stage', () => {
    expect(ending(path, first!, new Set(['a', 'b', 'guitar-1-check']))).toMatchObject({
      text: 'Stage 2. One lesson, then a check.',
      to: '/stages/2',
      action: 'Start stage 2',
    });
    expect(ending(path, first!, everything).action).toBe('Go to stage 2');
  });

  it('says when the next stage is not written yet, and when the path is finished', () => {
    expect(ending(path, second!, everything)).toMatchObject({ to: '/songs', text: expect.stringContaining('Coming later') as unknown });
    expect(ending(full, full.stages[4]!, new Set(stepsOf(full))).text).toContain('the whole path');
  });

  it('leads back to lessons that were skipped', () => {
    expect(ending(path, second!, new Set(['c', 'guitar-2-check'])).to).toBe('/');
  });
});

describe('what the neck shows', () => {
  it('has a chord only for lessons about one chord, and a shape only for guitar', () => {
    const steps = stepsIn('guitar', pathFor('guitar').stages[1]!);
    expect(steps.map(({ chord }) => chord)).toEqual(['Em', 'G', 'C', 'D', undefined, undefined, undefined, undefined]);
    expect(steps[2]?.shape?.frets).toEqual(['x', 3, 2, 0, 1, 0]);
    expect(steps.at(-1)).toMatchObject({ id: 'guitar-2-check', number: 8, title: 'Ready to move on?' });
    expect(stepsIn('piano', pathFor('piano').stages[1]!)[0]).toEqual(expect.not.objectContaining({ shape: expect.anything() as unknown }));
  });

  it('can draw every chord it shows on three frets, on every stage', () => {
    for (const step of paths.flatMap(({ instrument, stages }) => stages.flatMap((item) => stepsIn(instrument, item)))) {
      const frets = step.shape?.frets.filter((fret): fret is number => fret !== 'x' && fret > 0) ?? [1];
      const first = Math.max(...frets) <= 3 ? 1 : Math.min(...frets);
      expect(Math.max(...frets) - first, step.id).toBeLessThan(3);
    }
  });

  it('counts in words, for the longest stage too', () => {
    expect(inWords(0)).toBe('none');
    const longest = Math.max(...paths.flatMap(({ stages }) => stages.map(({ lessons }) => lessons.length)));
    expect(inWords(longest)).toMatch(/^[a-z]+$/);
    expect([1, 2, 3, 4, 5].map(stringOf)).toEqual([4, 3, 4, 2, 5]);
  });
});
