import type { ChordChart } from '../../../content/schema.ts';
import type { Strum } from '../../diagrams/StrumPattern.tsx';
import type { TrackEvent } from '../../audio/track.ts';
import { shapesWithCapo, transposeChords, transposeKey } from '../../music/chords.ts';
import { noteFromMidi, midi } from '../../music/notes.ts';

export interface Section {
  label: string;
  /** One for each bar, as they sound in the original key. */
  chords: string[];
}

/** The song in order. A song whose structure is not confirmed becomes one loop of its chords. */
export function sectionsOf({ progressions, sections }: ChordChart): Section[] {
  if (sections.length === 0) {
    return [{ label: 'Practice loop', chords: Object.values(progressions)[0]! }];
  }
  return sections.map(({ label, progression, bars }) => {
    const chords = progressions[progression]!;
    return { label, chords: Array.from({ length: bars }, (_, bar) => chords[bar % chords.length]!) };
  });
}

/** The bar each section starts on, from 0. */
export function firstBars(sections: Section[]): { label: string; first: number }[] {
  let bar = 0;
  return sections.map(({ label, chords }) => {
    const first = bar;
    bar += chords.length;
    return { label, first };
  });
}

type HasShape = (chord: string) => boolean;

/** Guitar shapes for some sounding chords, or null if the app has no diagram for one of them. */
export function guitarShapesFor(
  song: ChordChart,
  sounding: string[],
  { shift, capo, easy }: { shift: number; capo: number; easy: boolean },
  hasShape: HasShape,
): string[] | null {
  const shapes = shapesWithCapo(
    transposeChords(sounding, song.key, shift),
    transposeKey(song.key, shift),
    capo,
  ).map((shape) => (easy || !hasShape(shape) ? (song.guitar.easier[shape] ?? shape) : shape));
  return shapes.every(hasShape) ? shapes : null;
}

/** Capo positions, up to fret 9, where every chord has a diagram. */
export function capoChoices(song: ChordChart, shift: number, easy: boolean, hasShape: HasShape): number[] {
  const all = Object.values(song.progressions).flat();
  return Array.from({ length: 10 }, (_, capo) => capo).filter(
    (capo) => guitarShapesFor(song, all, { shift, capo, easy }, hasShape) !== null,
  );
}

/** The twelve keys, from six semitones down to five up. */
export const keyChoices = (song: ChordChart) =>
  Array.from({ length: 12 }, (_, i) => i - 6).map((shift) => ({
    shift,
    name: transposeKey(song.key, shift),
  }));

/** Raises notes by a capo. */
export const withCapo = (notes: string[], capo: number) =>
  notes.map((note) => noteFromMidi(midi(note) + capo));

export type RhythmId = 'hold' | 'beats' | 'down-up';

/** Our own patterns, not copied from any recording. */
export function rhythm(id: RhythmId, beatsPerBar: number): Strum[] {
  if (id === 'hold') return ['down', ...Array<Strum>(beatsPerBar - 1).fill(null)];
  if (id === 'beats') return Array<Strum>(beatsPerBar).fill('down');
  return beatsPerBar === 4
    ? ['down', null, 'down', 'up', null, 'up', 'down', 'up']
    : Array.from({ length: beatsPerBar * 2 }, (_, i) => (i === 1 ? null : i % 2 ? 'up' : 'down'));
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
    steps.flatMap((direction, step) => {
      if (!direction) return [];
      const rest = steps.slice(step + 1).findIndex(Boolean);
      const length = (rest < 0 ? steps.length - step : rest + 1) * size;
      return [
        {
          beat: bar * beatsPerBar + step * size,
          length,
          notes: bass ? [bass, ...notes] : notes,
          ...(strum && { strum: direction }),
        },
      ];
    }),
  );
}
