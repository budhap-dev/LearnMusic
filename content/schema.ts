import { z } from 'zod';

// The app imports only the types from this file, so Zod is not in the download.

const level = z.literal([1, 2, 3, 4, 5]);

export const guitarShape = z.strictObject({
  chord: z.string(),
  /** String 6 to string 1. */
  frets: z.array(z.union([z.int().min(0).max(15), z.literal('x')])).length(6),
  /** String 6 to string 1. 0 means no finger. */
  fingers: z.array(z.literal([0, 1, 2, 3, 4])).length(6),
  barre: z
    .strictObject({ fret: z.int().min(1), from: z.int().min(1).max(6), to: z.int().min(1).max(6) })
    .optional(),
  /** The stage that first uses it. */
  level,
});

export const pianoVoicing = z.strictObject({
  chord: z.string(),
  hand: z.literal(['left', 'right']),
  /** Lowest note first. */
  notes: z.array(z.string()).min(1),
  fingers: z.array(z.literal([1, 2, 3, 4, 5])).min(1),
  inversion: z.literal([0, 1, 2]),
  level,
});

export type GuitarShape = z.infer<typeof guitarShape>;
export type PianoVoicing = z.infer<typeof pianoVoicing>;
