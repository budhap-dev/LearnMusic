import type { Instrument } from '../storage/preferences.ts';

/** Something to sound at a moment in a track. */
export interface TrackEvent {
  /** From 0, counted in beats. */
  beat: number;
  /** How long it lasts, in beats. */
  length: number;
  /** Lowest first. */
  notes: readonly string[];
  /** Plays the notes one after another, quickly, as a guitarist does. */
  strum?: 'down' | 'up';
  /** A muted strum is a short scratch with no ringing. */
  touch?: 'mute' | 'loud' | 'soft';
  /** Lets the notes before it keep ringing, as in fingerpicking. */
  ring?: boolean;
  /** On piano with both hands: stops only the notes of the same hand. */
  hand?: 'left' | 'right';
}

export interface Track {
  instrument: Instrument;
  beatsPerBar: number;
  events: readonly TrackEvent[];
  /** Bars without a click, counted from 1. */
  quietBars?: readonly number[];
}

/** The number of beats, rounded up to whole bars. */
export function trackLength({ events, beatsPerBar }: Track): number {
  const end = Math.max(0, ...events.map((event) => event.beat + event.length));
  // Triplets do not add up exactly, and must not make an extra bar.
  return Math.max(0, Math.ceil(end / beatsPerBar - 1e-6)) * beatsPerBar;
}

/** The index of the event sounding at a beat, or -1. */
export function eventAt(events: readonly { beat: number; length: number }[], beat: number): number {
  // Beats come from dividing clock ticks, so allow for rounding at the edges.
  const at = beat + 1e-6;
  return events.findIndex((event) => at >= event.beat && at < event.beat + event.length);
}
