import type { Song } from '../../../content/schema.ts';
import type { Instrument } from '../../storage/preferences.ts';

type Done = { has: (id: string) => boolean };

export interface Filters {
  text: string;
  /** 0 shows every stage. */
  stage: number;
  kind: Song['kind'] | 'all';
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
  'technique:hands-together': 'Hands together',
  'technique:bass-staff': 'Reading the bass staff',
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

const isChord = (thing: string) => thing.startsWith('chord:');

/** The chords a song needs, and whether the student knows each one or an easier shape for it. */
export function chordsIn(
  song: Song,
  instrument: Instrument,
  missing: readonly string[],
): { name: string; learned: boolean }[] {
  if (song.kind !== 'chord-chart') return [];
  return song[instrument].requires
    .filter(isChord)
    .map((thing) => ({ name: thing.slice(6), learned: !missing.includes(thing) }));
}

/** "a, b and c". With a comma before the last one if an item has its own "and". */
const listed = (items: string[]) =>
  [items.slice(0, -1).join(', '), ...items.slice(-1)]
    .filter(Boolean)
    .join(items.some((item) => item.includes(' and ')) ? ', and ' : ' and ');

/** The notes and skills still to learn, as a short line. The chords of a chord song are shown, not listed here. */
export function restToLearn(song: Song, missing: readonly string[]): string | undefined {
  let things = missing.filter((thing) => song.kind === 'full-score' || !isChord(thing));
  if (things.length === 0) return undefined;
  const strings = ['notes:guitar-strings-1-2', 'notes:guitar-strings-3-4'];
  const everyString = strings.every((notes) => things.includes(notes));
  if (everyString) things = things.filter((thing) => !strings.includes(thing));
  const words = things.map((thing) => {
    const name = inWords(thing);
    if (isChord(thing)) return `the ${name}`;
    if (thing === 'technique:three-beats') return 'how to count three beats';
    const small = name.charAt(0).toLowerCase() + name.slice(1);
    return thing.startsWith('notes:') || thing === 'technique:five-finger-position' ? `the ${small}` : small;
  });
  const list = listed(everyString ? ['the notes on strings 1 to 4', ...words] : words);
  return song.kind === 'chord-chart' ? `Also learn: ${list}` : `Learn ${list}`;
}

export type GroupId = 'ready' | 'close' | 'far';

const groupNames = (instrument: Instrument): Record<GroupId, string> => ({
  ready: 'Ready to play',
  close: 'One or two things to learn',
  far: `Further along the ${instrument === 'guitar' ? 'neck' : 'keys'}`,
});

/** Songs by how close the student is to playing them, closest first. Empty groups are left out. */
export function grouped(songs: Song[], instrument: Instrument, missing: (song: Song) => readonly string[]) {
  const of = (song: Song): GroupId => {
    const left = missing(song).length;
    return left === 0 ? 'ready' : left <= 2 ? 'close' : 'far';
  };
  const names = groupNames(instrument);
  return (Object.keys(names) as GroupId[])
    .map((id) => ({ id, title: names[id], songs: songs.filter((song) => of(song) === id) }))
    .filter((group) => group.songs.length > 0);
}

/** Lower case with accents removed, so "fur" finds "Für". */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Whether a title and artist hold every word of a search. */
export const matches = ({ title, artist }: { title: string; artist: string }, text: string) =>
  plain(text).split(/\s+/).filter(Boolean).every((word) => plain(`${title} ${artist}`).includes(word));

export function search(
  songs: Song[],
  { text, stage, kind }: Filters,
  instrument: Instrument,
): Song[] {
  return songs
    .filter((song) => {
      const part = song[instrument];
      return (
        part !== undefined &&
        matches(song, text) &&
        (stage === 0 || part.stage === stage) &&
        (kind === 'all' || song.kind === kind)
      );
    })
    .sort(
      (a, b) =>
        a[instrument]!.stage - b[instrument]!.stage || a.title.localeCompare(b.title, 'en'),
    );
}
