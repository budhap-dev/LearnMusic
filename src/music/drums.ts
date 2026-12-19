export type DrumSound = 'kick' | 'snare' | 'hat';

/** Simple drum beats of our own, not copied from any recording. */
export type DrumId = 'none' | 'soft' | 'simple' | 'busy';

export interface DrumHit {
  /** From 0, in beats. */
  beat: number;
  sound: DrumSound;
}

const on = (sound: DrumSound, beats: number[]): DrumHit[] => beats.map((beat) => ({ beat, sound }));
const every = (step: number, beatsPerBar: number) =>
  Array.from({ length: beatsPerBar / step }, (_, i) => i * step);

/** One bar of a drum beat. The kick always marks beat 1, so a student can find it again. */
export function drumBar(id: DrumId, beatsPerBar: number): DrumHit[] {
  if (id === 'none') return [];
  const hats = on('hat', every(id === 'busy' && beatsPerBar !== 6 ? 0.5 : 1, beatsPerBar));
  if (id === 'soft') return [...on('kick', [0]), ...hats];

  const busy = id === 'busy';
  // Six quick beats are two groups of three.
  if (beatsPerBar === 6) return [...on('kick', busy ? [0, 5] : [0]), ...on('snare', [3]), ...hats];
  if (beatsPerBar === 3) return [...on('kick', busy ? [0, 1.5] : [0]), ...on('snare', busy ? [2] : [1, 2]), ...hats];
  return [...on('kick', busy ? [0, 2, 2.5] : [0, 2]), ...on('snare', [1, 3]), ...hats];
}
