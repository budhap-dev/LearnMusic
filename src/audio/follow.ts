// Following a recording that plays somewhere else. The app cannot hear it, so the student taps.
// Every time here is in seconds on the audio clock.

interface Tap {
  time: number;
  /** In beats from the start of the chart. It keeps growing when the chart goes round. */
  beat: number;
}

export interface Following extends Tap {
  /** With fractions, because half a beat a minute is a whole beat after two minutes. */
  bpm: number;
  /** The tap that the speed is measured from. */
  from: Tap;
}

export const TAPS_NEEDED = 4;
const SLOWEST = 30;
const FASTEST = 220;

/** Adds a tap to the ones before it. An uneven one, or one after a break, starts again. */
export function addTap(taps: readonly number[], time: number): number[] {
  const last = taps.at(-1);
  if (last === undefined) return [time];
  const gap = time - last;
  const usual = taps.length > 1 ? (last - taps[0]!) / (taps.length - 1) : gap;
  const even = gap > usual * 0.6 && gap < usual * 1.6;
  return even && gap <= 60 / SLOWEST && gap >= 60 / FASTEST ? [...taps, time] : [time];
}

/** The speed of evenly tapped beats, or null until there are enough. */
export function tempoOf(taps: readonly number[]): number | null {
  if (taps.length < TAPS_NEEDED) return null;
  // The line that fits all the taps best, so that one early or late tap matters less.
  const middle = (taps.length - 1) / 2;
  const mean = taps.reduce((sum, time) => sum + time, 0) / taps.length;
  let across = 0;
  let up = 0;
  taps.forEach((time, i) => {
    across += (i - middle) ** 2;
    up += (i - middle) * (time - mean);
  });
  return (60 * across) / up;
}

/** Starts the chart from its first beat. */
export const follow = (time: number, bpm: number): Following => ({ time, beat: 0, bpm, from: { time, beat: 0 } });

const beatsSince = (following: Following, time: number) =>
  following.beat + ((time - following.time) * following.bpm) / 60;

/** Where the chart is, from 0 up to its length. */
export const beatAt = (following: Following, time: number, length: number) =>
  Math.max(0, beatsSince(following, time)) % length;

/** Bars between two taps before they say more about the speed than about the student's timing. */
const BARS_TO_MEASURE = 4;

/** A tap on the first beat of a bar. Moves the chart to the nearest bar, and corrects the speed. */
export function backInTime(following: Following, time: number, beatsPerBar: number): Following {
  const { from } = following;
  const beat = Math.max(0, Math.round(beatsSince(following, time) / beatsPerBar) * beatsPerBar);
  const here = { time, beat };
  const beats = beat - from.beat;
  // The same bar again, so this is the better tap of the two.
  if (beats <= 0) return { ...here, bpm: following.bpm, from: here };
  if (beats < BARS_TO_MEASURE * beatsPerBar) return { ...here, bpm: following.bpm, from };
  const measured = (beats * 60) / (time - from.time);
  // A large difference means a wrong tap or a pause in the recording, not a different speed.
  const believable = Math.abs(measured / following.bpm - 1) < 0.08;
  return { ...here, bpm: believable ? measured : following.bpm, from: here };
}
