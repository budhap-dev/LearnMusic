import { describe, expect, it } from 'vitest';
import type { LearningPath } from '../../../content/schema.ts';
import { nextStep, stepAfter, stepsOf } from './steps.ts';

const stage = (n: 1 | 2 | 3 | 4 | 5, lessons: string[]) => ({ stage: n, title: '', lessons, check: [''] });
const path: LearningPath = {
  instrument: 'guitar',
  stages: [stage(1, ['a', 'b']), stage(2, ['c']), stage(3, []), stage(4, []), stage(5, [])],
};

describe('path steps', () => {
  it('puts a check after each written stage', () => {
    expect(stepsOf(path)).toEqual(['a', 'b', 'guitar-1-check', 'c', 'guitar-2-check']);
  });

  it('finds the first thing not done, even after skipping ahead', () => {
    expect(nextStep(path, new Set())).toBe('a');
    expect(nextStep(path, new Set(['a', 'c']))).toBe('b');
    expect(nextStep(path, new Set(stepsOf(path)))).toBeUndefined();
  });

  it('finds what follows a step', () => {
    expect(stepAfter(path, 'b')).toBe('guitar-1-check');
    expect(stepAfter(path, 'guitar-2-check')).toBeUndefined();
    expect(stepAfter(path, 'nothing')).toBeUndefined();
  });
});
