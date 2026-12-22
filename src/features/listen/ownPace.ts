import type { Verdict } from '../../music/hearing.ts';

// A melody played at the student's own pace: the app waits on one note until it hears it.
// Only "matched" moves on. "Not sure" stays, because a knock or a finger moving can sound
// like a quiet note, and the student should not lose their place to it.

/** How a note went: the last thing the app said about it, or skipped without a sound. */
export type Mark = Verdict | 'skipped';

export interface OwnPace {
  /** The note the app is waiting on, counted without rests. Past the end when finished. */
  at: number;
  /** One for each note played or skipped so far. */
  marks: Mark[];
  /** What the app said about the last sound, until the next one or a skip. */
  last?: Verdict;
}

export const fromTheStart: OwnPace = { at: 0, marks: [] };

export function heard({ at, marks }: OwnPace, verdict: Verdict): OwnPace {
  return { at: verdict === 'matched' ? at + 1 : at, marks: put(marks, at, verdict), last: verdict };
}

/** Moves on without hearing the note. A note already tried keeps what the app said about it. */
export function skip({ at, marks }: OwnPace): OwnPace {
  return { at: at + 1, marks: put(marks, at, marks[at] ?? 'skipped') };
}

export const finished = ({ at }: OwnPace, notes: number) => at >= notes;

/** A copy with one more mark, or one mark changed. */
function put(marks: readonly Mark[], at: number, mark: Mark): Mark[] {
  const copy = [...marks];
  copy[at] = mark;
  return copy;
}
