import type { Tune } from '../../../content/schema.ts';
import { transposeKey } from '../../music/chords.ts';
import { firstPosition } from '../../music/guitar.ts';
import { midi, noteFromMidi } from '../../music/notes.ts';
import type { Instrument } from '../../storage/preferences.ts';
import { writtenLength } from '../score/tex.ts';
import { FileProblem } from './problem.ts';

// Reads the melody from MusicXML, the format that music programs use to share written music.
// https://www.w3.org/2021/06/musicxml40/
// It takes the top line of the first part: one note at a time, as the player can show.

export interface Melody {
  title?: string;
  artist?: string;
  key: string;
  timeSignature: string;
  bpm: number | null;
  tune: Tune;
  remarks: string[];
}

interface Sound {
  /** In quarter notes. From the start of the bar, and later from the start of the piece. */
  start: number;
  length: number;
  pitch: number;
  name: string;
  /** Carries on from the same note before it. */
  tied: boolean;
}

interface Bar {
  sounds: Sound[];
  length: number;
}

const MOST_NOTES = 3000;
const CLOSE = 1e-4;
const tidy = (number: number) => Math.round(number * 1e9) / 1e9;

const majors = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];
const minors = ['Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#'];

const child = (parent: Element | undefined, name: string) =>
  parent && [...parent.children].find((element) => element.tagName === name);
const textOf = (parent: Element | undefined, name: string) => child(parent, name)?.textContent.trim() || undefined;
const numberOf = (parent: Element | undefined, name: string) => Number(textOf(parent, name) ?? NaN);

function parse(text: string): Element {
  const wrong = new FileProblem('The app cannot read this file. It may be damaged, or not be MusicXML.');
  // Names for pieces of text can be nested to fill the memory. Written music never needs them.
  if (/<!ENTITY/i.test(text)) throw wrong;
  const page = new DOMParser().parseFromString(text, 'application/xml');
  const root = page.documentElement;
  if (page.getElementsByTagName('parsererror').length > 0) throw wrong;
  if (root.tagName === 'score-timewise') {
    throw new FileProblem('This is a rare kind of MusicXML. Open it in a music program and save it as "partwise" MusicXML.');
  }
  if (root.tagName !== 'score-partwise') throw wrong;
  return root;
}

/** The melody of one part, from its first staff. */
function readPart(part: Element) {
  const bars: Bar[] = [];
  let divisions = 1;
  let time: { beats: number; unit: number; written: string } | undefined;
  let key = 'C major';
  let hasKey = false;
  let shift = 0;
  let keyChanges = false;

  for (const [index, measure] of [...part.children].filter(({ tagName }) => tagName === 'measure').entries()) {
    const sounds: Sound[] = [];
    let at = 0;
    let length = 0;
    let chordStart = 0;
    for (const item of measure.children) {
      const duration = (numberOf(item, 'duration') || 0) / divisions;
      if (item.tagName === 'attributes') {
        divisions = numberOf(item, 'divisions') || divisions;
        const written = child(item, 'time');
        if (written && child(written, 'beats')) {
          const next = {
            beats: numberOf(written, 'beats'),
            unit: numberOf(written, 'beat-type'),
            written: `${textOf(written, 'beats')}/${textOf(written, 'beat-type')}`,
          };
          if (time && time.written !== next.written) {
            throw new FileProblem(`The number of beats changes in bar ${index + 1}. The app can play only music that keeps the same number.`);
          }
          time = next;
        }
        const move = child(item, 'transpose');
        if (move) shift = (numberOf(move, 'chromatic') || 0) + 12 * (numberOf(move, 'octave-change') || 0);
        const signature = child(item, 'key');
        if (signature && child(signature, 'fifths')) {
          const minor = textOf(signature, 'mode') === 'minor';
          const tonic = (minor ? minors : majors)[numberOf(signature, 'fifths') + 7] ?? 'C';
          const next = `${tonic} ${minor ? 'minor' : 'major'}`;
          if (hasKey && next !== key) keyChanges = true;
          if (!hasKey) key = next;
          hasKey = true;
        }
      } else if (item.tagName === 'backup') at -= duration;
      else if (item.tagName === 'forward') at += duration;
      else if (item.tagName === 'note' && !child(item, 'grace') && !child(item, 'cue')) {
        const together = Boolean(child(item, 'chord'));
        if (!together) {
          chordStart = at;
          at += duration;
        }
        const pitch = child(item, 'pitch');
        if (pitch && Number(textOf(item, 'staff') ?? 1) === 1) {
          const step = textOf(pitch, 'step') ?? 'C';
          const alter = Math.round(numberOf(pitch, 'alter') || 0);
          const octave = numberOf(pitch, 'octave');
          const number = midi(`${step}${octave}`) + alter + shift;
          const simple = shift === 0 && Math.abs(alter) < 2;
          sounds.push({
            start: chordStart,
            length: duration,
            pitch: number,
            name: simple ? `${step}${['b', '', '#'][alter + 1]}${octave}` : noteFromMidi(number),
            tied: [...item.children].some((tie) => tie.tagName === 'tie' && tie.getAttribute('type') === 'stop'),
          });
        }
      }
      length = Math.max(length, at);
    }
    bars.push({ sounds, length });
  }
  return { bars, time, key: shift % 12 ? transposeKey(key, shift) : key, keyChanges };
}

/** One note at a time. Where several sound together, the highest. */
function topLine(sounds: Sound[]): Sound[] {
  const line: Sound[] = [];
  for (const sound of [...sounds].sort((a, b) => a.start - b.start || b.pitch - a.pitch)) {
    const last = line.at(-1);
    const end = last ? last.start + last.length : 0;
    if (last && sound.tied && sound.pitch === last.pitch && Math.abs(sound.start - end) < CLOSE) {
      last.length += sound.length;
    } else if (!last || sound.start > end - CLOSE) {
      line.push({ ...sound });
    } else if (sound.pitch > last.pitch && sound.start > last.start + CLOSE) {
      last.length = sound.start - last.start;
      line.push({ ...sound });
    }
  }
  return line;
}

/** Cuts a silence at the bar lines, into lengths that can be written. */
function rests(from: number, to: number, beatsPerBar: number, timeSignature: string): number[] {
  const lengths: number[] = [];
  let at = from;
  while (to - at > CLOSE) {
    const barEnd = (Math.floor(at / beatsPerBar + CLOSE) + 1) * beatsPerBar;
    const room = Math.min(to, barEnd) - at;
    const fits = [6, 4, 3, 2, 1.5, 1, 0.75, 0.5, 0.25].find(
      (length) => length <= room + CLOSE && writtenLength(length, timeSignature),
    );
    lengths.push(tidy(fits ?? room));
    at += fits ?? room;
  }
  return lengths;
}

export function readMusicXml(text: string): Melody {
  const root = parse(text);
  const parts = [...root.children].filter(({ tagName }) => tagName === 'part');
  const part = parts.find((item) => item.getElementsByTagName('pitch').length > 0);
  if (!part) throw new FileProblem('The app found no notes in this file.');
  const { bars, time, key, keyChanges } = readPart(part);
  if (!time) throw new FileProblem('This file does not say how many beats are in a bar, so the app cannot count it.');
  if (![2, 3, 4, 5, 6].includes(time.beats) || ![2, 4, 8].includes(time.unit)) {
    throw new FileProblem(`The app can count from 2 to 6 beats in a bar, and not ${time.written}.`);
  }

  // Every bar gets its full length, so that beat 1 stays beat 1.
  const full = (time.beats * 4) / time.unit;
  const sounds: Sound[] = [];
  let begin = 0;
  bars.forEach(({ sounds: inBar, length }, i) => {
    if (length > full + CLOSE) throw new FileProblem(`Bar ${i + 1} is longer than the others, so the app cannot count it.`);
    // A short first bar is an upbeat. It ends where the next bar begins.
    if (i === 0 && bars.length > 1) begin = full - length;
    sounds.push(...inBar.map((sound) => ({ ...sound, start: sound.start + begin })));
    begin += length;
    const next = bars[i + 1]?.length ?? 0;
    const inTwo = begin % full > CLOSE && Math.abs((begin % full) + next - full) < CLOSE;
    // A repeat can cut one bar in two, and then the halves belong together.
    if (!inTwo) begin = Math.ceil(begin / full - CLOSE) * full;
  });

  const line = topLine(sounds);
  if (line.length === 0) throw new FileProblem('The app found no melody on the top staff of this file.');
  if (line.length > MOST_NOTES) throw new FileProblem('This piece is too long for the app.');

  const beats = (quarters: number) => tidy((quarters * time.unit) / 4);
  const timeSignature = `${time.beats}/${time.unit}`;
  const notes: Tune['notes'] = [];
  let at = 0;
  for (const { start, length, name } of line) {
    const from = beats(start);
    notes.push(...rests(at, from, time.beats, timeSignature).map((rest) => ({ note: null, length: rest })));
    notes.push({ note: name, length: beats(length) });
    at = from + beats(length);
  }
  const end = Math.ceil(at / time.beats - CLOSE) * time.beats;
  notes.push(...rests(at, end, time.beats, timeSignature).map((rest) => ({ note: null, length: rest })));

  const speed = [...root.getElementsByTagName('sound')].map((sound) => Number(sound.getAttribute('tempo'))).find((bpm) => bpm > 0);
  const names = [...(child(root, 'part-list')?.children ?? [])];
  const name = textOf(names.find((item) => item.id === part.id), 'part-name');
  const has = (tag: string) => part.getElementsByTagName(tag).length > 0;
  // With both, the work is often a whole collection and the movement is the song.
  const title = textOf(root, 'movement-title') ?? textOf(child(root, 'work'), 'work-title');
  const creators = [...(child(root, 'identification')?.children ?? [])].filter(({ tagName }) => tagName === 'creator');
  const creator = creators.find((item) => item.getAttribute('type') === 'composer') ?? creators[0];

  return {
    title,
    artist: creator?.textContent.trim() || undefined,
    key,
    timeSignature,
    bpm: speed ? Math.round((speed * time.unit) / 4) : null,
    tune: {
      id: 'mine',
      title: title ?? '',
      rights: { basis: 'original-exercise', source: 'A file on this device.' },
      beatsPerBar: time.beats,
      notes,
    },
    remarks: [
      `The app plays the top line${parts.length > 1 && name ? ` of the first part, “${name.slice(0, 40)}”` : ''}, one note at a time.`,
      ...(has('repeat') || has('ending') ? ['Repeated parts are played once.'] : []),
      ...(has('harmony') ? ['The chord names in the file are not shown.'] : []),
      ...(keyChanges ? ['The key changes during the piece. The notes are right, but the written music shows only the first key.'] : []),
      ...(speed ? [] : ['The file does not give a speed, so the app starts at 60.']),
    ],
  };
}

const moved = (note: string, octaves: number) => note.replace(/-?\d+$/, (octave) => String(Number(octave) + octaves));

/** The tune with somewhere to play each note. On guitar it may move by whole octaves. Null if it does not fit. */
export function arrangeFor(tune: Tune, instrument: Instrument): { tune: Tune; octaves: number } | null {
  if (instrument === 'piano') return { tune, octaves: 0 };
  const pitches = tune.notes.flatMap(({ note }) => (note ? [midi(note)] : []));
  const low = Math.min(...pitches);
  const high = Math.max(...pitches);
  const fits = (top: number) =>
    [0, -1, 1, -2, 2, -3, 3].find((octaves) => low + octaves * 12 >= 40 && high + octaves * 12 <= top);
  // First within four frets of the nut, and then up to fret 12 on the highest string.
  const octaves = fits(68) ?? fits(76);
  if (octaves === undefined) return null;
  const notes = tune.notes.map(({ note, length }) => {
    if (!note) return { note, length };
    const name = moved(note, octaves);
    return { note: name, length, guitar: firstPosition(name)! };
  });
  return { tune: { ...tune, notes }, octaves };
}

/** Whether the app can draw it as written music: every note has one sign and stays inside its bar. */
export function canEngrave({ notes, beatsPerBar }: Tune, timeSignature: string): boolean {
  let beat = 0;
  return notes.every(({ length }) => {
    const bar = Math.floor(beat / beatsPerBar + CLOSE);
    beat += length;
    return writtenLength(length, timeSignature) !== undefined && beat <= (bar + 1) * beatsPerBar + CLOSE;
  });
}
