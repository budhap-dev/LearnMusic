import type { GuitarShape, PianoVoicing } from '../../content/schema.ts';
import { guitarShapes, pianoVoicings } from '../generated/content.ts';
import { shapeName } from '../music/guitar.ts';

// The content checks make sure that every chord a lesson names exists.

/** Undefined if the app has no picture of it. That happens only in a student's own file. */
export const findShape = (chord: string): GuitarShape | undefined =>
  guitarShapes.find((shape) => shapeName(shape) === chord);

export const shapeOf = (chord: string): GuitarShape => findShape(chord)!;

export const hasShape = (chord: string) => findShape(chord) !== undefined;

export const isBarre = (chord: string) => Boolean(shapeOf(chord).barre);

/** A left hand has one voicing of each chord. A right hand can have all three inversions. */
export const voicingOf = (chord: string, hand: 'left' | 'right', inversion = 0): PianoVoicing =>
  pianoVoicings.find(
    (voicing) => voicing.chord === chord && voicing.hand === hand && (hand === 'left' || voicing.inversion === inversion),
  )!;
