import type { GuitarShape, PianoVoicing } from '../../content/schema.ts';
import { guitarShapes, pianoVoicings } from '../generated/content.ts';
import { shapeName } from '../music/guitar.ts';

// The content checks make sure that every chord a lesson names exists.

export const shapeOf = (chord: string): GuitarShape =>
  guitarShapes.find((shape) => shapeName(shape) === chord)!;

export const hasShape = (chord: string) => guitarShapes.some((shape) => shapeName(shape) === chord);

export const isBarre = (chord: string) => Boolean(shapeOf(chord).barre);

export const voicingOf = (chord: string, hand: 'left' | 'right'): PianoVoicing =>
  pianoVoicings.find((voicing) => voicing.chord === chord && voicing.hand === hand)!;
