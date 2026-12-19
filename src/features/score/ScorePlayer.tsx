import { useState } from 'react';
import type { FullScore, Tune } from '../../../content/schema.ts';
import type { Instrument } from '../../storage/preferences.ts';
import { TunePlayer } from '../player/TunePlayer.tsx';
import { parts } from './parts.ts';

interface Props {
  song: FullScore;
  tune: Tune;
  instrument: Instrument;
}

/** A public-domain piece with its written music, whole or a few bars at a time. */
export function ScorePlayer({ song, tune, instrument }: Props) {
  const [chosen, setChosen] = useState(-1);
  const choices = parts(tune);

  return (
    <div className="space-y-5">
      <TunePlayer
        tune={tune}
        bars={choices[chosen]}
        bpm={song.bpm ?? 60}
        instrument={instrument}
        score={{ songKey: song.key, timeSignature: song.timeSignature }}
      />
      {choices.length > 1 && (
        <label className="block rounded-2xl bg-surface p-4 font-semibold">
          <span className="mb-1 block">Practise</span>
          <select
            value={chosen}
            onChange={(event) => setChosen(Number(event.target.value))}
            className="min-h-12 w-full rounded-xl border-2 border-muted bg-surface px-3"
          >
            <option value={-1}>The whole piece</option>
            {choices.map(([first, last], i) => (
              <option key={first} value={i}>
                Bars {first} to {last}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
