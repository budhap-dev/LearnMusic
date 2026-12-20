import type { ChordChart } from '../../../content/schema.ts';
import type { ImportedFile } from '../../storage/imports.ts';
import { toChart } from './chart.ts';
import { readChordPro, type SheetLine } from './chordpro.ts';
import { readMusicXml, type Melody } from './musicxml.ts';
import { FileProblem } from './problem.ts';
import { unzipOne } from './unzip.ts';

export type Opened =
  | { kind: 'chords'; song: ChordChart; lines: SheetLine[]; remarks: string[] }
  | { kind: 'melody'; melody: Melody; remarks: string[] };

const MOST_BYTES = 10_000_000;
const MOST_CHORDPRO = 200_000;

function decode(bytes: Uint8Array): string {
  const utf16 = (bytes[0] === 0xff && bytes[1] === 0xfe && 'utf-16le') || (bytes[0] === 0xfe && bytes[1] === 0xff && 'utf-16be');
  return new TextDecoder(utf16 || 'utf-8').decode(bytes);
}

/** Turns the text of a file into music. Throws a FileProblem if it cannot. */
export function openText({ format, text, title }: Pick<ImportedFile, 'format' | 'text' | 'title'>): Opened {
  if (format === 'musicxml') {
    const melody = readMusicXml(text);
    return { kind: 'melody', melody, remarks: melody.remarks };
  }
  const sheet = readChordPro(text);
  return { kind: 'chords', ...toChart(sheet, sheet.title ?? title) };
}

/** Reads a file that the student chose, and checks that the app can play it. */
export async function readFile(name: string, bytes: Uint8Array<ArrayBuffer>): Promise<Omit<ImportedFile, 'id' | 'addedAt'>> {
  if (bytes.length > MOST_BYTES) throw new FileProblem('This file is too large for the app.');
  let content = bytes;
  // What is inside decides the format, because the end of a file name is often missing or wrong.
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    const score = await unzipOne(bytes, (path) => /\.(musicxml|xml)$/i.test(path) && !path.startsWith('META-INF'), MOST_BYTES);
    if (!score) throw new FileProblem('The app found no music in this file. It can open ChordPro and MusicXML.');
    content = score;
  }
  const text = decode(content);
  if (text.includes('\0')) throw new FileProblem('The app cannot read this kind of file. It can open ChordPro and MusicXML.');
  const format = text.trimStart().startsWith('<') ? 'musicxml' : 'chordpro';
  if (format === 'chordpro' && text.length > MOST_CHORDPRO) throw new FileProblem('This file is too large for the app.');

  const fallback = name.replace(/\.[^.]*$/, '').slice(0, 120) || 'Untitled';
  const opened = openText({ format, text, title: fallback });
  const { title, artist } = opened.kind === 'chords' ? opened.song : opened.melody;
  return { format, text, title: (title || fallback).slice(0, 120), artist: (artist ?? '').slice(0, 120) };
}
