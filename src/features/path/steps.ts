import type { LearningPath } from '../../../content/schema.ts';
import { paths } from '../../generated/paths.ts';
import type { Instrument } from '../../storage/preferences.ts';

export type Stage = LearningPath['stages'][number];
type Done = { has: (id: string) => boolean };

export const pathFor = (instrument: Instrument): LearningPath =>
  paths.find((path) => path.instrument === instrument)!;

export const checkId = (instrument: Instrument, stage: number) => `${instrument}-${stage}-check`;

/** Where a lesson or stage check opens. */
export const linkTo = (id: string) => `/learn/${id}`;

/** Everything to do in order: each stage's lessons, then its check. Unwritten stages are left out. */
export function stepsOf(path: LearningPath): string[] {
  return path.stages.flatMap(({ stage, lessons }) =>
    lessons.length > 0 ? [...lessons, checkId(path.instrument, stage)] : [],
  );
}

/** The first thing not done yet, or undefined when everything is. */
export function nextStep(path: LearningPath, done: Done): string | undefined {
  return stepsOf(path).find((id) => !done.has(id));
}

/** What comes after a step, whether or not it is done. */
export function stepAfter(path: LearningPath, id: string): string | undefined {
  const steps = stepsOf(path);
  const index = steps.indexOf(id);
  return index < 0 ? undefined : steps[index + 1];
}

export const lessonsDone = (stage: Stage, done: Done) =>
  stage.lessons.filter((id) => done.has(id)).length;
