import type { TrackEvent } from '../../audio/track.ts';
import type { Pattern, Strum } from '../../diagrams/Lane.tsx';
import type { GuitarShape } from '../../../content/schema.ts';
import { noteAt } from '../../music/guitar.ts';
import { midi, noteFromMidi } from '../../music/notes.ts';
import { isPicking, pickedString, pickingSteps, type PickingId } from '../../music/picking.ts';

/** Raises notes by a capo. */
export const withCapo = (notes: string[], capo: number) =>
  notes.map((note) => noteFromMidi(midi(note) + capo));

/**
 * One strum a bar, one on every beat, one on every half beat, or a mix with gaps.
 * `muted` stops the strings on some beats, and `accents` makes some beats louder.
 */
export type RhythmId =
  | 'hold'
  | 'beats'
  | 'eighths'
  | 'down-up'
  | 'folk'
  | 'offbeat'
  | 'long-short'
  | 'muted'
  | 'accents'
  | 'broken'
  | PickingId;

/** Our own patterns, not copied from any recording. */
export function rhythm(id: RhythmId, beatsPerBar: number): Strum[] {
  if (id === 'hold') return ['down', ...Array<Strum>(beatsPerBar - 1).fill(null)];
  if (id === 'beats') return Array<Strum>(beatsPerBar).fill('down');
  if (id === 'eighths') {
    return Array.from({ length: beatsPerBar * 2 }, (_, i) => (i % 2 ? 'up' : 'down'));
  }
  if (id === 'folk') {
    return beatsPerBar === 4
      ? ['down', null, 'down', 'up', 'down', null, 'down', 'up']
      : Array.from({ length: beatsPerBar * 2 }, (_, i) => (i % 2 === 0 ? 'down' : i === beatsPerBar * 2 - 1 ? 'up' : null));
  }
  // A broken chord sounds one note on every half beat. brokenEvents chooses the notes.
  if (id === 'broken') return Array<Strum>(beatsPerBar * 2).fill('down');
  if (id === 'offbeat') return Array.from({ length: beatsPerBar * 2 }, (_, i) => (i % 2 ? 'up' : null));
  if (id === 'long-short') return Array.from({ length: beatsPerBar }, (_, i) => (i === 1 ? null : 'down'));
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

/** One bar of a rhythm for the lane, as strums or as the strings to pluck in a shape. */
export function barPattern(id: RhythmId, beatsPerBar: number, shape?: GuitarShape, guitar = Boolean(shape)): Pattern {
  if (shape && isPicking(id)) {
    const steps = pickingSteps(id, beatsPerBar).map((fingers) =>
      fingers.map((finger) => ({ finger, string: pickedString(finger, shape.frets) })),
    );
    return { kind: 'pick', steps };
  }
  const steps = rhythm(id, beatsPerBar);
  // A pianist has no up strums.
  return guitar ? { kind: 'strum', steps } : { kind: 'rhythm', steps: steps.map((step) => (step === 'up' ? 'down' : step)) };
}

/** Turns bars of chord shapes and a picking pattern into things to sound. Each chord rings until the next. */
export function pickingEvents(
  shapes: Pick<GuitarShape, 'frets'>[],
  id: PickingId,
  beatsPerBar: number,
  capo: number,
): TrackEvent[] {
  const steps = pickingSteps(id, beatsPerBar);
  const length = beatsPerBar / steps.length;
  return shapes.flatMap(({ frets }, bar) =>
    steps.map((fingers, step) => {
      const notes = fingers.map((finger) => {
        const string = pickedString(finger, frets);
        return noteAt(string, frets[6 - string] as number);
      });
      return { beat: bar * beatsPerBar + step * length, length, notes: withCapo(notes, capo), ring: step > 0 };
    }),
  );
}

/** Low, middle, high, middle: the order a pianist breaks a chord in. */
const BROKEN = [0, 1, 2, 1];

/**
 * Piano chords played one note at a time, on every half beat. The bass note sounds with the
 * first, and every note rings on until the next chord, as with the sustain pedal.
 */
export function brokenEvents(bars: { notes: string[]; bass?: string }[], beatsPerBar: number): TrackEvent[] {
  return bars.flatMap(({ notes, bass }, bar) =>
    Array.from({ length: beatsPerBar * 2 }, (_, step) => {
      const note = notes[BROKEN[step % BROKEN.length]! % notes.length]!;
      return {
        beat: bar * beatsPerBar + step / 2,
        length: 0.5,
        notes: step === 0 && bass ? [bass, note] : [note],
        ring: step > 0,
      };
    }),
  );
}

/** Takes the sound out of some bars, counted from 1. */
export function withQuietBars(events: TrackEvent[], quietBars: readonly number[], beatsPerBar: number): TrackEvent[] {
  const barOf = ({ beat }: TrackEvent) => Math.floor(beat / beatsPerBar) + 1;
  return [
    ...events.filter((event) => !quietBars.includes(barOf(event))),
    // An event with no notes stops whatever was ringing.
    ...quietBars.map((bar) => ({ beat: (bar - 1) * beatsPerBar, length: beatsPerBar, notes: [] })),
  ].sort((a, b) => a.beat - b.beat);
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
