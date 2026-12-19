import type { GuitarShape, PianoVoicing } from '../../content/schema.ts';
import { guitarShapes, pianoVoicings } from '../generated/content.ts';

// The content checks make sure that every chord a lesson names exists.

export const shapeOf = (chord: string): GuitarShape =>
  guitarShapes.find((shape) => shape.chord === chord)!;

export const voicingOf = (chord: string, hand: 'left' | 'right'): PianoVoicing =>
  pianoVoicings.find((voicing) => voicing.chord === chord && voicing.hand === hand)!;
