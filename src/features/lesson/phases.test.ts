import { describe, expect, it } from 'vitest';
import { lessons } from '../../generated/lessons.ts';
import { nextLabel, phaseGroups, phaseNames } from './phases.ts';

const stepsOf = (id: string) => lessons.find((lesson) => lesson.id === id)!.steps;
const strip = (id: string) =>
  phaseGroups(stepsOf(id))
    .map(({ phase, count }) => `${phaseNames[phase]} ${count}`)
    .join(', ');

describe('phaseGroups', () => {
  it('keeps the order of a lesson that goes back to an earlier phase', () => {
    expect(strip('guitar-1-06')).toBe('See 1, Slowly 1, See 1, Slowly 2, In time 1');
    expect(strip('piano-1-02')).toBe('See 2, Slowly 1, Hear 1');
  });

  it.each(lessons.map(({ id }) => id))('covers every step of %s once, in order, with room for the buttons', (id) => {
    const steps = stepsOf(id);
    const groups = phaseGroups(steps);
    expect(groups.flatMap(({ phase, count }) => Array<string>(count).fill(phase))).toEqual(steps.map(({ phase }) => phase));
    groups.forEach(({ from }, i) => expect(from).toBe(i === 0 ? 0 : groups[i - 1]!.from + groups[i - 1]!.count));
    expect(groups.length).toBeLessThanOrEqual(5);
  });
});

describe('nextLabel', () => {
  it('says what comes next', () => {
    const steps = stepsOf('guitar-1-06');
    expect(steps.map((_, index) => nextLabel(steps, index))).toEqual([
      'Next: try it slowly',
      'Next: see it',
      'Next: try it slowly',
      'Next: another slow try',
      'Next: play it in time',
      'Finish',
    ]);
  });
});
