import type { TrackEvent } from '../../audio/track.ts';
import type { Strum } from '../../diagrams/StrumPattern.tsx';
import { midi, noteFromMidi } from '../../music/notes.ts';

/** Raises notes by a capo. */
export const withCapo = (notes: string[], capo: number) =>
  notes.map((note) => noteFromMidi(midi(note) + capo));

/**
 * One strum a bar, one on every beat, one on every half beat, or a mix with gaps.
 * `muted` stops the strings on some beats, and `accents` makes some beats louder.
 */
export type RhythmId = 'hold' | 'beats' | 'eighths' | 'down-up' | 'muted' | 'accents';

/** Our own patterns, not copied from any recording. */
export function rhythm(id: RhythmId, beatsPerBar: number): Strum[] {
  if (id === 'hold') return ['down', ...Array<Strum>(beatsPerBar - 1).fill(null)];
  if (id === 'beats') return Array<Strum>(beatsPerBar).fill('down');
  if (id === 'eighths') {
    return Array.from({ length: beatsPerBar * 2 }, (_, i) => (i % 2 ? 'up' : 'down'));
  }
  if (id === 'muted') return Array.from({ length: beatsPerBar }, (_, i) => (i % 2 ? 'mute' : 'down'));
  if (id === 'accents') {
    // Loud on 2 and 4, or on 1 when there are three beats.
    const loud = (i: number) => (beatsPerBar === 4 ? i % 2 === 1 : i === 0);
    return Array.from({ length: beatsPerBar }, (_, i) => (loud(i) ? 'loud' : 'soft'));
  }
  return beatsPerBar === 4
    ? ['down', null, 'down', 'up', null, 'up', 'down', 'up']
    : Array.from({ length: beatsPerBar * 2 }, (_, i) => (i === 1 ? null : i % 2 ? 'up' : 'down'));
}

/** Turns bars of notes and a rhythm into things to sound. */
export function eventsFor(
  bars: { notes: string[]; bass?: string }[],
  steps: Strum[],
  beatsPerBar: number,
  strum: boolean,
): TrackEvent[] {
  const size = beatsPerBar / steps.length;
  return bars.flatMap(({ notes, bass }, bar) =>
    steps.flatMap((kind, step) => {
      if (!kind) return [];
      const touch = kind === 'down' || kind === 'up' ? undefined : kind;
      const rest = steps.slice(step + 1).findIndex(Boolean);
      const length = (rest < 0 ? steps.length - step : rest + 1) * size;
      return [
        {
          beat: bar * beatsPerBar + step * size,
          length,
          notes: bass ? [bass, ...notes] : notes,
          ...(strum && { strum: kind === 'up' ? ('up' as const) : ('down' as const) }),
          ...(touch && { touch }),
        },
      ];
    }),
  );
}
