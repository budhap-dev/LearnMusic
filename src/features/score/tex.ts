import type { Tune } from '../../../content/schema.ts';
import type { Instrument } from '../../storage/preferences.ts';

// Writes a tune as alphaTex, the text format that alphaTab reads.
// https://alphatab.net/docs/alphatex/introduction

/** Note lengths in quarter notes. A dot makes a note half as long again. */
const lengths: Record<number, string> = {
  4: '1',
  3: '2{d}',
  2: '2',
  1.5: '4{d}',
  1: '4',
  0.75: '8{d}',
  0.5: '8',
  0.25: '16',
};

/** The note that gets one beat: 4 in 3/4, 8 in 6/8. */
const beatUnit = (timeSignature: string) => Number(timeSignature.split('/')[1]);

/** One beat in alphaTab's ticks, which count 960 for a quarter note. */
export const ticksPerBeat = (timeSignature: string) => (960 * 4) / beatUnit(timeSignature);

/** How to write a length in beats, or undefined when it needs more than one note. */
export const writtenLength = (beats: number, timeSignature: string): string | undefined =>
  lengths[(beats * 4) / beatUnit(timeSignature)];

interface Score {
  tune: Tune;
  /** Such as "E minor". */
  songKey: string;
  timeSignature: string;
  instrument: Instrument;
}

/** Notes as bars of alphaTex, with `write` for each note and `r` for a rest. */
function barsOf(notes: { note: string | null; length: number }[], beatsPerBar: number, timeSignature: string, write: (index: number) => string) {
  const bars: string[][] = [];
  let beat = 0;
  notes.forEach(({ note, length }, index) => {
    const bar = Math.floor(beat / beatsPerBar);
    (bars[bar] ??= []).push(`${note === null ? 'r' : write(index)}.${writtenLength(length, timeSignature)!}`);
    beat += length;
  });
  return bars.map((bar) => bar.join(' ')).join(' | ');
}

export function toTex({ tune, songKey, timeSignature, instrument }: Score): string {
  const guitar = instrument === 'guitar';
  const melody = barsOf(tune.notes, tune.beatsPerBar, timeSignature, (i) => {
    const { note, guitar: place } = tune.notes[i]!;
    return guitar ? `${place!.fret}.${place!.string}` : note!;
  });

  const [tonic, mode] = songKey.split(' ') as [string, string];
  const lines = [
    `\\track "${guitar ? 'Guitar' : 'Piano'}"`,
    guitar ? '\\staff {score tabs}' : '\\staff {score}',
    // Guitar music is written an octave higher than it sounds. Piano music is not.
    guitar ? '\\tuning E4 B3 G3 D3 A2 E2' : '\\tuning piano \\displaytranspose 0',
    `\\ts ${timeSignature.replace('/', ' ')} \\ks ${tonic}${mode === 'minor' ? 'minor' : ''}`,
    melody,
  ];
  // The left hand goes on a bass staff below, joined to the one above.
  if (!guitar && tune.left) {
    const left = tune.left;
    lines.push('\\staff {score}', '\\tuning piano \\displaytranspose 0', '\\clef F4');
    lines.push(barsOf(left, tune.beatsPerBar, timeSignature, (i) => left[i]!.note!));
  }
  return lines.join('\n');
}
