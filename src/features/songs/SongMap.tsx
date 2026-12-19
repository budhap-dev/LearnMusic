import type { ChordChart } from '../../../content/schema.ts';
import { shapesWithCapo, transposeChords } from '../../music/chords.ts';
import { ChordName } from '../../diagrams/ChordName.tsx';
import type { Instrument } from '../../storage/preferences.ts';
import { sectionsOf } from './arrange.ts';

interface Props {
  song: ChordChart;
  instrument: Instrument;
}

/** The whole song at a glance: each section, with one box for each bar. */
export function SongMap({ song, instrument }: Props) {
  const written = (chords: string[]) =>
    instrument === 'guitar'
      ? shapesWithCapo(chords, song.key, song.guitar.capo)
      : transposeChords(chords, song.key, -song.piano.keyboardTranspose);

  return (
    <ol aria-label={`Map of ${song.title}`} className="mx-auto max-w-md space-y-3">
      {sectionsOf(song).map(({ label, chords }, i) => (
        <li key={i} className="card p-4">
          <p className="mb-2 flex justify-between font-bold">
            <span>{label}</span>
            <span className="font-normal text-muted">{chords.length} bars</span>
          </p>
          <ol aria-label="Chords" className="grid grid-cols-4 gap-1.5">
            {written(chords).map((chord, bar) => (
              <li
                key={bar}
                className="grid min-h-10 place-items-center rounded-lg border-2 border-text text-lg"
              >
                <ChordName>{chord}</ChordName>
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ol>
  );
}
