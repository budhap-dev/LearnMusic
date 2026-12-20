import { useState } from 'react';
import type { FullScore, Tune } from '../../../content/schema.ts';
import { Select } from '../../app/components/Select.tsx';
import type { Instrument } from '../../storage/preferences.ts';
import { DrumSelect, useDrums } from '../player/DrumSelect.tsx';
import { TunePlayer } from '../player/TunePlayer.tsx';
import { parts } from './parts.ts';

interface Props {
  song: Pick<FullScore, 'key' | 'bpm' | 'drums'> & { timeSignature: string };
  tune: Tune;
  instrument: Instrument;
  /** Shows written music above the neck or keys. Without it, the notes are on the lane. */
  written?: boolean;
}

/** A public-domain piece with its written music, whole or a few bars at a time. */
export function ScorePlayer({ song, tune, instrument, written = true }: Props) {
  const [chosen, setChosen] = useState(-1);
  const choices = parts(tune);
  useDrums(song.drums);

  return (
    <div className="space-y-5">
      <TunePlayer
        tune={tune}
        bars={choices[chosen]}
        bpm={song.bpm ?? 60}
        instrument={instrument}
        score={written ? { songKey: song.key, timeSignature: song.timeSignature } : undefined}
      />
      <div className="column">
        <section aria-label="How to play it" className="card flex flex-wrap gap-4 p-4">
          {choices.length > 1 && (
            <Select label="Practise" value={chosen} onChange={(value) => setChosen(Number(value))}>
              <option value={-1}>The whole piece</option>
              {choices.map(([first, last], i) => (
                <option key={first} value={i}>
                  Bars {first} to {last}
                </option>
              ))}
            </Select>
          )}
          <DrumSelect />
        </section>
      </div>
    </div>
  );
}
