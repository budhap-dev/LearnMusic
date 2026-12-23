import { z } from 'zod';

// The app imports only the types from this file, so Zod is not in the download.

const level = z.literal([1, 2, 3, 4, 5]);

export const guitarShape = z.strictObject({
  chord: z.string(),
  /** For a second shape of the same chord, such as "Small F". Lessons and songs use this name. */
  name: z.string().optional(),
  /** String 6 to string 1. */
  frets: z.array(z.union([z.int().min(0).max(15), z.literal('x')])).length(6),
  /** String 6 to string 1. 0 means no finger. */
  fingers: z.array(z.literal([0, 1, 2, 3, 4])).length(6),
  barre: z
    .strictObject({ fret: z.int().min(1), from: z.int().min(1).max(6), to: z.int().min(1).max(6) })
    .optional(),
  /** The stage that first uses it, or how hard it is when no lesson teaches it. */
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

// Lessons

const instrument = z.literal(['guitar', 'piano']);
const stage = z.literal([1, 2, 3, 4, 5]);
const noteName = z.string().regex(/^[A-G][#b]?[1-7]$/, 'must be a note such as "C4"');
/** Short enough to read at a glance from a music stand. */
const line = z.string().min(1).max(190);

const fretPlace = z.strictObject({
  string: z.int().min(1).max(6),
  fret: z.int().min(0).max(12),
  finger: z.int().min(1).max(4).optional(),
});

const keyPlace = z.strictObject({
  note: noteName,
  finger: z.int().min(1).max(5).optional(),
  hand: z.literal(['left', 'right']).optional(),
});

const rhythmId = z.literal([
  'hold',
  'beats',
  'eighths',
  'down-up',
  'folk',
  'offbeat',
  'long-short',
  'muted',
  'accents',
  /** Piano: the notes of each chord one at a time, on every half beat. */
  'broken',
  'pick',
  'pick-flow',
  'pick-pinch',
]);

/** The one main picture of a lesson step. */
export const visual = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('picture'),
    name: z.literal(['guitar-parts', 'guitar-posture', 'piano-posture', 'press-near-fret', 'capo']),
    /** The part to point out, for `guitar-parts`. */
    highlight: z.literal(['body', 'neck', 'head', 'strings']).optional(),
  }),
  z.strictObject({
    type: z.literal('hand'),
    hand: z.literal(['left', 'right']),
    active: z.array(z.int()).optional(),
    /** For the plucking hand on guitar: p, i, m and a in place of numbers. */
    letters: z.boolean().default(false),
  }),
  /** One button for each guitar string. */
  z.strictObject({ type: z.literal('strings') }),
  /** Listens through the microphone and shows how far each string is from its note. */
  z.strictObject({ type: z.literal('tuner') }),
  z.strictObject({ type: z.literal('fretboard'), notes: z.array(fretPlace).min(1) }),
  z.strictObject({ type: z.literal('tab'), notes: z.array(fretPlace).min(1) }),
  z.strictObject({
    type: z.literal('keyboard'),
    from: noteName,
    to: noteName,
    marks: z.array(keyPlace),
    names: z.literal(['all', 'marked', 'none']).default('marked'),
  }),
  z.strictObject({
    type: z.literal('staff'),
    notes: z.array(noteName).min(1),
    clef: z.literal(['treble', 'bass']).default('treble'),
  }),
  z.strictObject({
    type: z.literal('chord'),
    chord: z.string(),
    hand: z.literal(['left', 'right']).default('right'),
    /** On piano: 1 or 2 puts the lowest one or two notes at the top. */
    inversion: z.literal([0, 1, 2]).default(0),
  }),
  /** A game: find each note in turn. */
  z.strictObject({
    type: z.literal('find-keys'),
    from: noteName,
    to: noteName,
    notes: z.array(noteName).min(2),
    ask: z.literal(['name', 'staff']).default('name'),
    /** For `staff`: the staff the note is shown on. */
    clef: z.literal(['treble', 'bass']).default('treble'),
  }),
  z.strictObject({ type: z.literal('find-frets'), places: z.array(fretPlace).min(2) }),
  /** Play along with a tune from content/tunes. */
  z.strictObject({
    type: z.literal('play-tune'),
    tune: z.string(),
    /** On piano, the hand or hands to play. `left` and `both` need the tune's left hand. */
    hands: z.literal(['right', 'left', 'both']).default('right'),
    /** First and last bar, counted from 1. */
    bars: z.tuple([z.int().min(1), z.int().min(1)]).optional(),
    bpm: z.int().min(30).max(160),
  }),
  /** Play one chord a bar, in a rhythm. */
  z.strictObject({
    type: z.literal('play-chords'),
    chords: z.array(z.string()).min(1),
    /** On piano. `both` plays the chord in the right hand and its bass note in the left. */
    hand: z.literal(['left', 'right', 'both']).default('right'),
    /** On piano, the inversion of each chord in the right hand. Root position when left out. */
    inversions: z.array(z.literal([0, 1, 2])).optional(),
    rhythm: rhythmId.default('hold'),
    /** Bars with no sound and no click, counted from 1, to test the student's own timing. */
    quietBars: z.array(z.int().min(1)).default([]),
    beatsPerBar: z.literal([3, 4]).default(4),
    /** Guitar only. The same shapes sound this many semitones higher. */
    capo: z.int().min(0).max(7).default(0),
    bpm: z.int().min(30).max(160),
  }),
  /** The sections of a chord chart from content/songs, as a map. */
  z.strictObject({ type: z.literal('song-map'), song: z.string() }),
  /** Play a whole chord chart, with its choices. */
  z.strictObject({
    type: z.literal('play-song'),
    song: z.string(),
    rhythm: rhythmId.default('hold'),
  }),
]);

export const lesson = z.strictObject({
  id: z.string().regex(/^(guitar|piano)-[1-5]-\d\d$/),
  instrument,
  stage,
  title: line,
  /** What the student will do, in a few words, for the Learn page. */
  summary: z.string().min(1).max(50),
  /** Such as "chord:G" or "technique:capo". Songs compare these with what they need. */
  teaches: z.array(z.string().regex(/^(chord|technique|notes):/)).min(1),
  steps: z
    .array(
      z.strictObject({
        phase: z.literal(['see', 'hear', 'slow', 'in-time']),
        title: line,
        text: line,
        tip: line.optional(),
        show: visual,
      }),
    )
    .min(2)
    .max(8),
});

export const path = z.strictObject({
  instrument,
  stages: z
    .array(
      z.strictObject({
        stage,
        title: line,
        /** What the student can do at the end, in a few words, for the All stages page. */
        goal: z.string().min(1).max(40),
        /** Lesson ids, in order. Empty until the stage is written. */
        lessons: z.array(z.string()),
        /** "Ready to move on when you can…" */
        check: z.array(line).min(1),
      }),
    )
    .length(5),
});

/** A public-domain melody or an original exercise. Never a copyrighted one. */
export const tune = z.strictObject({
  id: z.string(),
  title: line,
  rights: z.strictObject({
    basis: z.literal(['public-domain', 'original-exercise']),
    source: z.string().min(1),
  }),
  beatsPerBar: z.int().min(2).max(6),
  /**
   * The notes are where a guitar sounds them. 1 plays the melody an octave higher on piano, in the
   * treble staff, where the right hand plays.
   */
  pianoOctave: z.literal(1).optional(),
  notes: z
    .array(
      z.strictObject({
        /** null is a rest. */
        note: noteName.nullable(),
        /** In beats. */
        length: z.number().positive(),
        guitar: fretPlace.optional(),
        /** Right-hand finger. */
        pianoFinger: z.int().min(1).max(5).optional(),
      }),
    )
    .min(1),
  /** The piano's left hand, on the bass staff, as long as the notes above. Our own arrangement. */
  left: z
    .array(
      z.strictObject({
        /** null is a rest. */
        note: noteName.nullable(),
        /** In beats. */
        length: z.number().positive(),
        finger: z.int().min(1).max(5).optional(),
      }),
    )
    .min(1)
    .optional(),
});

export type Visual = z.infer<typeof visual>;
export type Lesson = z.infer<typeof lesson>;
export type LessonStep = Lesson['steps'][number];
/** What the Learn page shows of a lesson. Made from the lesson by scripts/build-content.ts. */
export interface LessonCard {
  title: string;
  summary: string;
  /** The chord, when the lesson is about a single one. */
  chord?: string;
  shape?: GuitarShape;
}
export type LearningPath = z.infer<typeof path>;
export type Tune = z.infer<typeof tune>;

// Songs. The rules behind this are in docs/SONG_CONTENT.md.

const requirement = z.string().regex(/^(chord|technique|notes):/);
const key = z.string().regex(/^[A-G][#b]? (major|minor)$/, 'must be a key such as "E major"');

const webPage = z.url({ protocol: /^https$/ });

const songBase = {
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: line,
  artist: line,
  /** Only a person who has played the song may set this to `verified`. */
  status: z.literal(['draft', 'verified']),
  /** What is not confirmed yet. */
  toVerify: z.array(line),
  verifiedBy: z.string().optional(),
  verifiedOn: z.iso.date().optional(),
  key,
  timeSignature: z.literal(['3/4', '4/4', '6/8']),
  bpm: z.int().min(30).max(220).nullable(),
  /** Our own drum beat to start with. Leave it out for a song by someone else. */
  drums: z.literal(['soft', 'simple', 'busy']).optional(),
  /** The artist's or publisher's own pages. They open in a new tab, only when pressed. */
  links: z.strictObject({ recording: webPage.nullable(), sheetMusic: webPage.nullable() }),
};

/**
 * Section names are limited to these, so that words from a song can never be used as one.
 */
const sectionLabel = z
  .string()
  .regex(/^(Intro|Verse|Pre-chorus|Chorus|Bridge|Instrumental|Outro)( [1-9])?$/);

/**
 * A modern song: chords and structure only. Strict objects refuse any other field, so
 * adding lyrics or a melody stops the build.
 */
export const chordChart = z.strictObject({
  ...songBase,
  kind: z.literal('chord-chart'),
  guitar: z.strictObject({
    stage,
    capo: z.int().min(0).max(9),
    shapesKey: key,
    /** Our own rhythm to start with. Leave it out for a song by someone else. */
    rhythm: rhythmId.optional(),
    requires: z.array(requirement).min(1),
    /** Simpler shapes to use in place of harder ones. */
    easier: z.record(z.string(), z.string()).default({}),
  }),
  piano: z.strictObject({
    stage,
    easyKey: key,
    /** The number to set on a keyboard's transpose button so that the easy key sounds right. */
    keyboardTranspose: z.int().min(-6).max(6),
    rhythm: rhythmId.optional(),
    requires: z.array(requirement).min(1),
  }),
  /** Chords as they sound, one for each bar. */
  progressions: z.record(z.string(), z.array(z.string()).min(1)),
  sections: z.array(
    z.strictObject({ label: sectionLabel, progression: z.string(), bars: z.int().min(1).max(64) }),
  ),
  /** `original` is a song written for this app. */
  rights: z.strictObject({ basis: z.literal(['chords-and-structure-only', 'original']) }),
});

/** A public-domain work or an original exercise, with its melody in content/tunes. */
export const fullScore = z.strictObject({
  ...songBase,
  kind: z.literal('full-score'),
  /** A tune id. The tune records where it came from. */
  score: z.string(),
  guitar: z.strictObject({ stage, requires: z.array(requirement).min(1) }).optional(),
  piano: z.strictObject({ stage, requires: z.array(requirement).min(1) }).optional(),
});

export const song = z.discriminatedUnion('kind', [chordChart, fullScore]);

export type ChordChart = z.infer<typeof chordChart>;
export type FullScore = z.infer<typeof fullScore>;
export type Song = z.infer<typeof song>;
