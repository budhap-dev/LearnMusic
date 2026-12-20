import { tidyChord } from '../../music/chords.ts';
import { FileProblem } from './problem.ts';

// Reads ChordPro, a text format with chords in square brackets between the words.
// https://www.chordpro.org/chordpro/

export interface SheetPart {
  /** As the file writes it, if the app does not know it. */
  chord?: string;
  text: string;
}

export interface SheetLine {
  kind: 'heading' | 'words';
  parts: SheetPart[];
}

export interface ChordSheet {
  title?: string;
  artist?: string;
  /** As written in the file. */
  key?: string;
  time?: string;
  capo?: number;
  tempo?: number;
  /** The chords as written, in the order they are played. */
  sections: { label: string; chords: string[] }[];
  lines: SheetLine[];
  /** Chords that the app cannot read, so it leaves them out of the music. */
  unknown: string[];
  moreSongs: boolean;
}

const MOST_CHORDS = 500;

const environments: Record<string, string> = {
  start_of_verse: 'Verse',
  sov: 'Verse',
  start_of_chorus: 'Chorus',
  soc: 'Chorus',
  start_of_bridge: 'Bridge',
  sob: 'Bridge',
  start_of_grid: 'Part',
  sog: 'Part',
};
/** Parts of a file in another format, such as tab. The app does not read them. */
const skipped = /^(start_of_(tab|abc|ly|svg|textblock|musicxml)|sot)$/;
const PART = /^(intro|verse|pre-?chorus|chorus|bridge|refrain|instrumental|interlude|solo|outro|ending|coda|tag)\b/i;

const isChordless = (chord: string) => /^n\.?\s?c\.?$/i.test(chord);

/** "label="Verse 1"" and "Verse 1" both name a part. */
const labelIn = (value: string) => (/label\s*=\s*"([^"]*)"/.exec(value)?.[1] ?? value).trim().slice(0, 24);

export function readChordPro(text: string): ChordSheet {
  const sheet: ChordSheet = { sections: [], lines: [], unknown: [], moreSongs: false };
  let section: ChordSheet['sections'][number] | undefined;
  let chorus: string[] = [];
  let skipUntilEnd = false;
  let grid = false;

  const begin = (label: string) => {
    section = { label, chords: [] };
    sheet.sections.push(section);
  };
  const heading = (label: string) => sheet.lines.push({ kind: 'heading', parts: [{ text: label }] });
  const add = (written: string): string => {
    const chord = tidyChord(written);
    if (!chord) {
      if (!isChordless(written) && !sheet.unknown.includes(written)) sheet.unknown.push(written);
      return written;
    }
    if (!section) begin('Part');
    section!.chords.push(chord);
    return chord;
  };

  const directive = (name: string, value: string) => {
    if (name === 'meta') {
      const [, key = '', rest = ''] = /^(\S+)\s*(.*)$/.exec(value) ?? [];
      if (key !== 'meta') directive(key.toLowerCase(), rest);
    } else if (name === 'title' || name === 't') sheet.title ??= value;
    else if (name === 'artist' || name === 'subtitle' || name === 'st') sheet.artist ??= value;
    else if (name === 'composer') sheet.artist ??= value;
    else if (name === 'key') sheet.key ??= value;
    else if (name === 'time') sheet.time ??= value;
    else if (name === 'capo') sheet.capo ??= Number.parseInt(value, 10);
    else if (name === 'tempo') sheet.tempo ??= Number.parseFloat(value);
    else if (skipped.test(name)) skipUntilEnd = true;
    else if (environments[name]) {
      grid = name === 'start_of_grid' || name === 'sog';
      const label = (!grid && labelIn(value)) || environments[name];
      begin(label);
      if (label !== 'Part') heading(label);
    } else if (/^(end_of_|eo[vcbgt]$)/.test(name)) {
      if (section?.label.startsWith('Chorus')) chorus = section.chords;
      section = undefined;
      grid = false;
    } else if (name === 'chorus') {
      const label = labelIn(value) || 'Chorus';
      sheet.sections.push({ label, chords: [...chorus] });
      section = undefined;
      heading(label);
    } else if (/^(comment|c|ci|cb|comment_italic|comment_box|highlight)$/.test(name) && value) {
      if (PART.test(value)) begin(labelIn(value));
      heading(value);
    }
  };

  for (const line of text.split(/\r\n|\r|\n/)) {
    if (line.startsWith('#')) continue;
    const [, name, value = ''] = /^\s*\{\s*([^:}\s]+)\s*:?\s*(.*?)\s*\}\s*$/.exec(line) ?? [];
    if (name) {
      const known = name.toLowerCase();
      if (skipUntilEnd) {
        if (/^(end_of_|eot$)/.test(known)) skipUntilEnd = false;
        continue;
      }
      if (known === 'new_song' || known === 'ns') {
        if (sheet.lines.length === 0) continue;
        sheet.moreSongs = true;
        break;
      }
      directive(known, value);
      continue;
    }
    if (skipUntilEnd) continue;
    if (!line.trim()) {
      if (sheet.lines.at(-1)?.parts.length) sheet.lines.push({ kind: 'words', parts: [] });
      continue;
    }
    if (grid) {
      // Only bar lines, dots and chords. Anything else is a note to the player.
      const chords = line.split(/[\s|:~]+/).filter((cell) => tidyChord(cell));
      if (chords.length > 0) sheet.lines.push({ kind: 'words', parts: chords.map((cell) => ({ chord: add(cell), text: ' ' })) });
      continue;
    }
    const parts: SheetPart[] = [];
    let end = 0;
    let chord: string | undefined;
    const put = (words: string) => {
      if (words || chord) parts.push({ ...(chord && { chord }), text: words });
    };
    for (const match of line.matchAll(/\[([^\]]*)\]/g)) {
      put(line.slice(end, match.index));
      const written = match[1]!.trim();
      // A star marks a remark, such as [*slowly], and not a chord.
      chord = written && !written.startsWith('*') ? add(written) : undefined;
      end = match.index + match[0].length;
    }
    put(line.slice(end));
    sheet.lines.push({ kind: 'words', parts });
  }

  while (sheet.lines.at(-1)?.parts.length === 0) sheet.lines.pop();
  sheet.sections = numbered(sheet.sections.filter(({ chords }) => chords.length > 0));
  const count = sheet.sections.reduce((sum, { chords }) => sum + chords.length, 0);
  if (count === 0) {
    throw new FileProblem('The app found no chords in this file. In ChordPro, chords are in square brackets, such as [G].');
  }
  if (count > MOST_CHORDS) throw new FileProblem(`This song has more than ${MOST_CHORDS} chords, which is too long for the app.`);
  return sheet;
}

/** "Verse" twice becomes "Verse 1" and "Verse 2". A chorus comes back, so it keeps its name. */
function numbered(sections: ChordSheet['sections']) {
  const seen = new Map<string, number>();
  return sections.map(({ label, chords }) => {
    const repeats = (label === 'Verse' || label === 'Part') && sections.filter((other) => other.label === label).length > 1;
    if (!repeats) return { label, chords };
    seen.set(label, (seen.get(label) ?? 0) + 1);
    return { label: `${label} ${seen.get(label)}`, chords };
  });
}
