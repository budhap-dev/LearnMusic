import { useMemo, useState } from 'react';
import type { FullScore, Tune } from '../../../content/schema.ts';
import { Icon } from '../../app/components/icons.tsx';
import { Select } from '../../app/components/Select.tsx';
import { stop as stopMusic } from '../../audio/transport.ts';
import { triedOnGuitar } from '../../music/hearing.ts';
import type { Instrument } from '../../storage/preferences.ts';
import { ListenControls, NoteMarks } from '../listen/Listening.tsx';
import { useOwnPace } from '../listen/useOwnPace.ts';
import { DrumSelect, useDrums } from '../player/DrumSelect.tsx';
import { cut, handsOf, type Hands } from '../player/melody.ts';
import { TunePlayer } from '../player/TunePlayer.tsx';
import { useLearned } from '../songs/useSongs.ts';
import { parts } from './parts.ts';

const handNames: Record<Hands, string> = { both: 'Both hands', right: 'Right hand', left: 'Left hand' };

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
  // Kept, because new bars would load the music again.
  const choices = useMemo(() => parts(tune), [tune]);
  const bars = choices[chosen];
  useDrums(song.drums);
  const handChoices = instrument === 'piano' ? handsOf(tune) : [];
  // Until a lesson has put the hands together, the music starts with the right hand alone.
  const together = useLearned('technique:hands-together');
  const [hands, setHands] = useState<Hands>(together ? (handChoices[0] ?? 'right') : 'right');

  const notes = useMemo(() => cut(tune, bars), [tune, bars]);
  // Only what the trial on a real guitar showed can be heard reliably. See ARCHITECTURE.md.
  const canListen = instrument === 'guitar' && notes.length > 0 && notes.every(({ note }) => triedOnGuitar(note));
  const [listen, setListen] = useState(false);
  const listening = useOwnPace(notes);
  const startListening = () => {
    stopMusic(); // The app's own sound would be heard too.
    listening.reset();
    setListen(true);
    void listening.start();
  };

  return (
    <div className="space-y-5">
      <TunePlayer
        tune={tune}
        bars={bars}
        bpm={song.bpm ?? 60}
        instrument={instrument}
        hands={hands}
        score={written ? { songKey: song.key, timeSignature: song.timeSignature } : undefined}
        waitingOn={listen ? listening.pace.at : undefined}
        controls={listen ? <ListenControls listening={listening} onLeave={() => setListen(false)} /> : undefined}
      />
      <div className="column space-y-5">
        <section aria-label="How to play it" className="card flex flex-wrap items-end gap-4 p-4">
          {choices.length > 1 && (
            <Select
              label="Practise"
              value={chosen}
              onChange={(value) => {
                setChosen(Number(value));
                listening.reset();
              }}
            >
              <option value={-1}>The whole piece</option>
              {choices.map(([first, last], i) => (
                <option key={first} value={i}>
                  Bars {first} to {last}
                </option>
              ))}
            </Select>
          )}
          {handChoices.length > 1 && (
            <Select label="Hands" value={hands} onChange={(value) => setHands(handChoices.find((choice) => choice === value) ?? hands)}>
              {handChoices.map((choice) => (
                <option key={choice} value={choice}>
                  {handNames[choice]}
                </option>
              ))}
            </Select>
          )}
          {!listen && <DrumSelect />}
          {canListen && !listen && (
            <div className="space-y-1">
              <button type="button" onClick={startListening} className="btn btn-quiet">
                <Icon name="microphone" />
                Listen as I play
              </button>
              <p className="max-w-xs text-sm text-muted">
                Play each note at your own pace, and the app says whether it heard it. Sound stays on this device.
              </p>
            </div>
          )}
        </section>
        {listen && <NoteMarks notes={notes} listening={listening} />}
      </div>
    </div>
  );
}
