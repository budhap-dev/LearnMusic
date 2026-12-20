import type { ChordChart } from '../../../content/schema.ts';
import { likelyKey, tidyChord, transposeChords, transposeKey } from '../../music/chords.ts';
import { chroma } from '../../music/notes.ts';
import { hasShape, isBarre } from '../chords.ts';
import { capoChoices, guitarShapesFor, suggestCapo } from '../songs/arrange.ts';
import type { ChordSheet, SheetLine } from './chordpro.ts';

/** "F#m" to "F# minor", or null. */
export function keyFrom(written = ''): string | null {
  const [, tonic, mode] = /^\s*([A-G][#b]?)\s*(m|min|minor|maj|major|M)?\s*$/.exec(written) ?? [];
  return tonic ? `${tonic} ${mode?.startsWith('mi') || mode === 'm' ? 'minor' : 'major'}` : null;
}

const count = (number: number, what: string) => `${number} ${what}${number === 1 ? '' : 's'}`;

/** Makes a chord sheet into a song that the app can play, and says what it had to decide. */
export function toChart(sheet: ChordSheet, title: string): { song: ChordChart; lines: SheetLine[]; remarks: string[] } {
  const written = sheet.sections.flatMap(({ chords }) => chords);
  const fileKey = keyFrom(sheet.key);
  const writtenKey = fileKey ?? likelyKey(written);
  const fileCapo = sheet.capo && sheet.capo > 0 && sheet.capo <= 9 ? sheet.capo : 0;
  const key = transposeKey(writtenKey, fileCapo);

  const fileTime = /^\s*(3\/4|4\/4|6\/8)\s*$/.exec(sheet.time ?? '')?.[1] as ChordChart['timeSignature'] | undefined;
  const bpm = sheet.tempo && sheet.tempo >= 30 && sheet.tempo <= 220 ? Math.round(sheet.tempo) : null;
  const minor = key.endsWith('minor');
  // From 5 down to 6 up, so that the easy key is always one the player offers.
  const keyboardTranspose = ((chroma(key.split(' ')[0]!) - (minor ? 9 : 0) + 5 + 12) % 12) - 5;

  const song: ChordChart = {
    id: 'mine',
    title,
    artist: sheet.artist ?? '',
    kind: 'chord-chart',
    status: 'draft',
    toVerify: [],
    key,
    timeSignature: fileTime ?? '4/4',
    bpm,
    guitar: { stage: 1, capo: fileCapo, shapesKey: writtenKey, requires: [], easier: {} },
    piano: { stage: 1, easyKey: minor ? 'A minor' : 'C major', keyboardTranspose, requires: [] },
    // In ChordPro the chords are the shapes to play. The app stores them as they sound.
    progressions: Object.fromEntries(
      sheet.sections.map(({ chords }, i) => [`part-${i}`, transposeChords(chords, writtenKey, fileCapo)]),
    ),
    sections: sheet.sections.map(({ label, chords }, i) => ({ label, progression: `part-${i}`, bars: chords.length })),
    links: { recording: null, sheetMusic: null },
    rights: { basis: 'chords-and-structure-only' },
  };
  if (!fileCapo) song.guitar.capo = bestCapo(song);

  const sounding = (chord: string) =>
    tidyChord(chord) ? transposeChords([chord], writtenKey, fileCapo)[0]! : chord;

  return {
    song,
    lines: sheet.lines.map(({ kind, parts }) => ({
      kind,
      parts: parts.map(({ chord, text }) => ({ ...(chord && { chord: sounding(chord) }), text })),
    })),
    remarks: [
      'Each chord gets one bar, because a ChordPro file does not say how long a chord lasts. The song may change chords sooner or later.',
      ...(fileKey ? [] : [`The file does not name a key. The app worked out ${writtenKey} from the chords.`]),
      ...(fileTime
        ? []
        : [sheet.time ? `The app cannot count ${sheet.time.trim()} here, so it counts four beats in a bar.` : 'The file does not say how many beats are in a bar. The app counts four.']),
      ...(song.guitar.capo > 0 && !fileCapo ? [`On guitar, the app suggests a capo on fret ${song.guitar.capo} for easier shapes.`] : []),
      ...(sheet.unknown.length > 0
        ? [`The app cannot read ${count(sheet.unknown.length, 'chord')}, and leaves ${sheet.unknown.length === 1 ? 'it' : 'them'} out of the music: ${sheet.unknown.slice(0, 8).join(', ')}.`]
        : []),
      ...(sheet.moreSongs ? ['The file has more than one song. The app opened the first.'] : []),
    ],
  };
}

/** No capo if every chord has a picture. Otherwise the fret with the most pictures. */
function bestCapo(song: ChordChart): number {
  if (capoChoices(song, 0, true, hasShape).includes(0)) return 0;
  const suggested = suggestCapo(song, 0, true, { hasShape, isBarre });
  if (suggested !== undefined) return suggested;
  const all = Object.values(song.progressions).flat();
  const pictures = (capo: number) =>
    all.filter((chord) => guitarShapesFor(song, [chord], { shift: 0, capo, easy: true }, hasShape)).length;
  return Array.from({ length: 8 }, (_, capo) => capo).sort((a, b) => pictures(b) - pictures(a) || a - b)[0]!;
}
