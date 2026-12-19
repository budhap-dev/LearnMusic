import type { Song } from '../../../content/schema.ts';
import type { Instrument } from '../../storage/preferences.ts';

type Done = { has: (id: string) => boolean };

export interface Filters {
  text: string;
  /** 0 shows every stage. */
  stage: number;
  kind: Song['kind'] | 'all';
  readyOnly: boolean;
}

/** What a song needs that the student has not learned yet. Null if it has no part for this instrument. */
export function stillToLearn(
  song: Song,
  instrument: Instrument,
  done: Done,
  teaches: Record<string, string[]>,
): string[] | null {
  const part = song[instrument];
  if (!part) return null;
  const learned = new Set(
    Object.entries(teaches)
      .filter(([id]) => id.startsWith(`${instrument}-`) && done.has(id))
      .flatMap(([, things]) => things),
  );
  return part.requires.filter((thing) => {
    if (learned.has(thing)) return false;
    // An easier shape is enough, such as Bm7 in place of Bm.
    const easier = song.kind === 'chord-chart' && instrument === 'guitar' ? song.guitar.easier : {};
    const simple = easier[thing.replace('chord:', '')];
    return !(simple && learned.has(`chord:${simple}`));
  });
}

/** The first lesson that teaches something, or undefined if it is not written yet. */
export function lessonFor(
  thing: string,
  instrument: Instrument,
  teaches: Record<string, string[]>,
): string | undefined {
  return Object.keys(teaches)
    .sort()
    .find((id) => id.startsWith(`${instrument}-`) && teaches[id]?.includes(thing));
}

const names: Record<string, string> = {
  'technique:capo': 'Using a capo',
  'technique:five-finger-position': 'Five-finger position',
  'notes:guitar-strings-1-2': 'Notes on strings 1 and 2',
  'notes:guitar-strings-3-4': 'Notes on strings 3 and 4',
  'notes:guitar-sharps': 'Sharps on strings 3 and 4',
  'technique:slash-chords': 'Slash chords',
  'technique:song-map': 'Reading a song map',
  'technique:three-beats': 'Counting three beats',
  'technique:down-strums': 'Down strums',
  'technique:up-strums': 'Up strums',
};

/** "chord:Am" to "Am chord". */
export const inWords = (thing: string) =>
  names[thing] ??
  (thing.startsWith('chord:')
    ? `${thing.slice(6)} chord`
    : thing.replace(/^\w+:/, '').replaceAll('-', ' '));

/** Lower case with accents removed, so "fur" finds "Für". */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

export function search(
  songs: Song[],
  { text, stage, kind, readyOnly }: Filters,
  instrument: Instrument,
  isReady: (song: Song) => boolean,
): Song[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  return songs
    .filter((song) => {
      const part = song[instrument];
      const haystack = plain(`${song.title} ${song.artist}`);
      return (
        part !== undefined &&
        words.every((word) => haystack.includes(word)) &&
        (stage === 0 || part.stage === stage) &&
        (kind === 'all' || song.kind === kind) &&
        (!readyOnly || isReady(song))
      );
    })
    .sort(
      (a, b) =>
        a[instrument]!.stage - b[instrument]!.stage || a.title.localeCompare(b.title, 'en'),
    );
}
