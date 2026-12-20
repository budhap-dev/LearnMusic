import { midi, frequency } from '../music/notes.ts';
import type { Instrument } from '../storage/preferences.ts';
import { buffer, fade, heardNow, hush, openOutput, output, play } from './output.ts';
import { pianoNote, pluckedString } from './tones.ts';

// The short tune at the end of a stage. It is scheduled on the audio clock and tells the picture
// which note is being heard. It does without the transport, which is too large for the Learn page.

/** The whole tune fits in this many seconds, however many notes it has. */
export const TUNE = 1.5;

/** The time from one note to the next, in seconds. */
export const gapFor = (notes: number) => Math.min(0.15, TUNE / notes);

/** Shorter than a usual note, because a slow phone has several to work out at once. */
const tuneNote = (instrument: Instrument, note: string) =>
  buffer(`tune ${instrument} ${midi(note)}`, (rate) =>
    (instrument === 'guitar' ? pluckedString : pianoNote)(frequency(note), rate, TUNE),
  );

/**
 * Gets the sounds ready. Call it from the tap that ends the stage, because a browser allows
 * sound only from a tap, and the tune comes a moment later.
 */
export function prepareTune(instrument: Instrument, notes: readonly string[]) {
  try {
    openOutput();
    notes.forEach((note) => tuneNote(instrument, note));
  } catch {
    // No sound on this device. The page then leaves out the tune.
  }
}

export interface Tune {
  /** Which note is being heard, from 0. Below 0 before the first one, and null at the end. */
  noteNow: () => number | null;
  stop: () => void;
}

/** Starts the tune, or returns null where there can be no sound. */
export function playTune(instrument: Instrument, notes: readonly string[]): Tune | null {
  try {
    openOutput();
    if (output.state !== 'running') return null;
    const bus = output.createGain();
    bus.connect(output.destination);
    const gap = gapFor(notes.length);
    const sounds = notes.map((note) => tuneNote(instrument, note));
    const start = output.currentTime + 0.05;
    hush(start);
    sounds.forEach((sound, i) => play(sound, start + i * gap, 0.3, bus));
    return {
      noteNow: () => {
        const note = Math.floor((heardNow() - start) / gap);
        return note < notes.length ? note : null;
      },
      stop: () => fade(bus, output.currentTime),
    };
  } catch {
    return null;
  }
}
