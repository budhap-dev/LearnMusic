import type { LessonStep } from '../../../content/schema.ts';

type Phase = LessonStep['phase'];

export interface PhaseGroup {
  phase: Phase;
  /** The first step of the group, counted from 0, and how many there are. */
  from: number;
  count: number;
}

/** Neighbouring steps of one phase, in the lesson's own order. A phase may come back later. */
export function phaseGroups(steps: readonly { phase: Phase }[]): PhaseGroup[] {
  const groups: PhaseGroup[] = [];
  steps.forEach(({ phase }, index) => {
    const last = groups.at(-1);
    if (last?.phase === phase) last.count++;
    else groups.push({ phase, from: index, count: 1 });
  });
  return groups;
}

export const phaseNames: Record<Phase, string> = {
  see: 'See',
  hear: 'Hear',
  slow: 'Slowly',
  'in-time': 'In time',
};

const change: Record<Phase, string> = {
  see: 'see it',
  hear: 'hear it',
  slow: 'try it slowly',
  'in-time': 'play it in time',
};

const more: Record<Phase, string> = {
  see: 'another look',
  hear: 'another listen',
  slow: 'another slow try',
  'in-time': 'another go',
};

/** What the button after a step says. */
export function nextLabel(steps: readonly { phase: Phase }[], index: number): string {
  const next = steps[index + 1]?.phase;
  if (!next) return 'Finish';
  return `Next: ${(next === steps[index]?.phase ? more : change)[next]}`;
}
