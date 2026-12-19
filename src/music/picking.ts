/** The letters guitarists use for the plucking hand: thumb, index, middle and ring. */
export type PickingFinger = 'p' | 'i' | 'm' | 'a';

export type PickingId = 'pick' | 'pick-flow' | 'pick-pinch';

/** Our own patterns. Fingers in one string are plucked together. */
const patterns: Record<PickingId, { three: string[]; four: string[] }> = {
  pick: { three: ['p', 'i', 'm'], four: ['p', 'i', 'm', 'a'] },
  'pick-flow': {
    three: ['p', 'i', 'm', 'a', 'm', 'i'],
    four: ['p', 'i', 'm', 'i', 'a', 'i', 'm', 'i'],
  },
  'pick-pinch': { three: ['pa', 'i', 'm'], four: ['pa', 'i', 'm', 'i'] },
};

export const isPicking = (id: string): id is PickingId => id in patterns;

/** One bar of a pattern. Six beats are two groups of three. */
export function pickingSteps(id: PickingId, beatsPerBar: number): PickingFinger[][] {
  const { three, four } = patterns[id];
  const steps = beatsPerBar === 4 ? four : beatsPerBar === 6 ? [...three, ...three] : three;
  return steps.map((fingers) => [...fingers] as PickingFinger[]);
}

const strings = { i: 3, m: 2, a: 1 };

/** The thumb plays the lowest string of the chord. Each finger keeps its own string. */
export function pickedString(finger: PickingFinger, frets: readonly (number | 'x')[]): number {
  return finger === 'p' ? 6 - frets.findIndex((fret) => fret !== 'x') : strings[finger];
}

/** The strings plucked at a moment in the bar, counted in beats. */
export function pluckedAt(
  id: PickingId,
  beatsPerBar: number,
  inBar: number,
  frets: readonly (number | 'x')[],
): number[] {
  const steps = pickingSteps(id, beatsPerBar);
  const fingers = steps[Math.floor((inBar / beatsPerBar) * steps.length + 1e-6)] ?? [];
  return fingers.map((finger) => pickedString(finger, frets));
}
