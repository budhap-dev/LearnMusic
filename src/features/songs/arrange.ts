import type { ChordChart } from '../../../content/schema.ts';
import { shapesWithCapo, transposeChords, transposeKey } from '../../music/chords.ts';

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

/** Simpler shapes for any song, as a new key can bring in a barre chord. */
const easierAnywhere: Record<string, string> = { F: 'Small F', Bm: 'Bm7' };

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
  ).map((shape) => (easy || !hasShape(shape) ? (song.guitar.easier[shape] ?? easierAnywhere[shape] ?? shape) : shape));
  return shapes.every(hasShape) ? shapes : null;
}

/** Capo positions, up to fret 9, where every chord has a diagram. */
export function capoChoices(song: ChordChart, shift: number, easy: boolean, hasShape: HasShape): number[] {
  const all = Object.values(song.progressions).flat();
  return Array.from({ length: 10 }, (_, capo) => capo).filter(
    (capo) => guitarShapesFor(song, all, { shift, capo, easy }, hasShape) !== null,
  );
}

/**
 * Where to put a capo when the student asks for one: where the song has it, if that still works,
 * and otherwise the lowest fret with the fewest barre chords. Undefined if no fret works.
 */
export function suggestCapo(
  song: ChordChart,
  shift: number,
  easy: boolean,
  { hasShape, isBarre }: { hasShape: HasShape; isBarre: HasShape },
): number | undefined {
  const frets = capoChoices(song, shift, easy, hasShape).filter((capo) => capo > 0);
  if (shift === 0 && frets.includes(song.guitar.capo)) return song.guitar.capo;
  const all = [...new Set(Object.values(song.progressions).flat())];
  const barres = (capo: number) => guitarShapesFor(song, all, { shift, capo, easy }, hasShape)!.filter(isBarre).length;
  return frets.sort((a, b) => barres(a) - barres(b) || a - b)[0];
}

/** The chords of a song that the app cannot show without a capo. */
export function missingWithoutCapo(song: ChordChart, shift: number, easy: boolean, hasShape: HasShape): string[] {
  const all = [...new Set(Object.values(song.progressions).flat())];
  return all
    .filter((chord) => !guitarShapesFor(song, [chord], { shift, capo: 0, easy }, hasShape))
    .map((chord) => transposeChords([chord], song.key, shift)[0]!);
}

/** The twelve keys, from six semitones down to five up. */
export const keyChoices = (song: ChordChart) =>
  Array.from({ length: 12 }, (_, i) => i - 6).map((shift) => ({
    shift,
    name: transposeKey(song.key, shift),
  }));
