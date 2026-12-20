import type { GuitarShape, LearningPath } from '../../../content/schema.ts';
import { lessonCards, paths } from '../../generated/paths.ts';
import type { Instrument } from '../../storage/preferences.ts';

export type Stage = LearningPath['stages'][number];
export type Done = { has: (id: string) => boolean };

/** One thing to do on the path: a lesson, or the check at the end of a stage. */
export interface Step {
  id: string;
  /** Its place in the stage, from 1. */
  number: number;
  title: string;
  summary: string;
  /** For a lesson about one chord. Shown in place of the title. */
  chord?: string;
  shape?: GuitarShape;
}

export const pathFor = (instrument: Instrument): LearningPath =>
  paths.find((path) => path.instrument === instrument)!;

export const checkId = (instrument: Instrument, stage: number) => `${instrument}-${stage}-check`;

/** Where a lesson or stage check opens. */
export const linkTo = (id: string) => `/learn/${id}`;

/** The lessons of a stage, then its check. A stage that is not written yet has none. */
export function idsOf(instrument: Instrument, { stage, lessons }: Stage): string[] {
  return lessons.length > 0 ? [...lessons, checkId(instrument, stage)] : [];
}

/** The same, with what to show for each. */
export const stepsIn = (instrument: Instrument, stage: Stage): Step[] =>
  idsOf(instrument, stage).map((id, i) => ({
    id,
    number: i + 1,
    ...(lessonCards[id] ?? { title: 'Ready to move on?', summary: 'Try a few things, and see if you are ready.' }),
  }));

/** Everything to do in order, over the whole path. */
export const stepsOf = (path: LearningPath): string[] => path.stages.flatMap((stage) => idsOf(path.instrument, stage));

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

/** The stage the student is in. Once everything is done, the last one that is written. */
export function currentStage(path: LearningPath, done: Done): Stage {
  const written = path.stages.filter((stage) => stage.lessons.length > 0);
  const next = nextStep(path, done);
  return written.find((stage) => idsOf(path.instrument, stage).includes(next ?? '')) ?? written.at(-1)!;
}

/** The page that shows a step on the neck. */
export function placeOf(path: LearningPath, id: string, done: Done): string {
  const stage = path.stages.find((item) => idsOf(path.instrument, item).includes(id));
  return !stage || stage === currentStage(path, done) ? '/' : `/stages/${stage.stage}`;
}

export const lessonsDone = (stage: Stage, done: Done) =>
  stage.lessons.filter((id) => done.has(id)).length;

/** How far the student is in a stage, in a few words. */
export function statusOf(instrument: Instrument, stage: Stage, done: Done): string {
  if (stage.lessons.length === 0) return 'Coming later';
  if (idsOf(instrument, stage).every((id) => done.has(id))) return 'Done';
  const count = lessonsDone(stage, done);
  return count > 0 ? `${count} of ${stage.lessons.length} done` : `${stage.lessons.length} lessons`;
}

const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

/** A count as a word. A stage never has more than twelve steps. */
export const inWords = (count: number): string => words[count] ?? String(count);

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** The guitar string that each step's note sits on, so that a finished stage draws a tune. */
const melody = [4, 3, 4, 2, 5, 4, 3, 4, 2, 3, 5, 4];
export const stringOf = (step: number): number => melody[(step - 1) % melody.length]!;
