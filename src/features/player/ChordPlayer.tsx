import { useMemo } from 'react';
import { useBeat, useTrack } from '../../audio/hooks.ts';
import { trackLength, type Track } from '../../audio/track.ts';
import { BeatCount } from '../../diagrams/BeatCount.tsx';
import { ChordDiagram } from '../../diagrams/ChordDiagram.tsx';
import { Keyboard } from '../../diagrams/Keyboard.tsx';
import { Timeline } from '../../diagrams/Timeline.tsx';
import { shapeNotes } from '../../music/guitar.ts';
import { usePreferences, type Instrument } from '../../storage/preferences.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';
import { shapeOf, voicingOf } from '../chords.ts';
import { PlayerControls } from './PlayerControls.tsx';

interface Props {
  chords: string[];
  hand: 'left' | 'right';
  bpm: number;
  instrument: Instrument;
}

const BEATS = 4;

/** One chord a bar: play it on 1 and let it ring while counting to 4. */
export function ChordPlayer({ chords, hand, bpm, instrument }: Props) {
  const leftHanded = usePreferences().guitarHand === 'left';
  const reduced = useReducedMotion();
  const track = useMemo<Track>(
    () => ({
      instrument,
      beatsPerBar: BEATS,
      events: chords.map((chord, bar) =>
        instrument === 'guitar'
          ? { beat: bar * BEATS, length: BEATS, notes: shapeNotes(shapeOf(chord).frets), strum: 'down' as const }
          : { beat: bar * BEATS, length: BEATS, notes: voicingOf(chord, hand).notes },
      ),
    }),
    [instrument, chords, hand],
  );
  useTrack(track, bpm);

  const beat = useBeat((b) => (b === null ? null : reduced ? Math.floor(b) : b));
  const at = Math.max(0, beat ?? 0);
  const bar = Math.floor(at / BEATS) % chords.length;
  const chord = chords[bar]!;
  const next = chords[(bar + 1) % chords.length]!;
  const playing = beat !== null && beat >= 0;
  const inBar = beat === null ? null : Math.floor(((beat % BEATS) + BEATS) % BEATS);
  const voicing = instrument === 'piano' ? voicingOf(chord, hand) : undefined;
  const shape = instrument === 'guitar' ? shapeOf(chord) : undefined;

  return (
    <div className="space-y-3">
      <Timeline
        items={chords.map((label, i) => ({ beat: i * BEATS, length: BEATS, label }))}
        length={trackLength(track)}
        beatsPerBar={BEATS}
        beat={beat ?? 0}
        started={beat !== null}
        loop
        description={`Chords in order: ${chords.join(', ')}`}
        className="w-full"
      />
      <div
        className={
          shape ? 'flex items-center justify-center gap-6' : 'flex flex-col items-center gap-2'
        }
      >
        <p className={shape ? 'w-24 text-center' : 'flex items-baseline gap-4'}>
          <span className="block text-6xl font-bold">{chord}</span>
          <span className="text-lg text-muted">
            {beat !== null && beat < 0 ? 'Get ready…' : next === chord ? 'Keep going' : `Next: ${next}`}
          </span>
        </p>
        {shape && (
          <ChordDiagram
            shape={shape}
            next={shapeOf(next)}
            progress={reduced ? 0 : Math.max(0, (at % BEATS) - (BEATS - 1))}
            activeStrings={
              playing && inBar === 0
                ? [6, 5, 4, 3, 2, 1].filter((string) => shape.frets[6 - string] !== 'x')
                : []
            }
            leftHanded={leftHanded}
            className="w-44"
          />
        )}
        {voicing && (
          <Keyboard
            from={hand === 'left' ? 'C3' : 'C4'}
            to={hand === 'left' ? 'B3' : 'E5'}
            description={`${hand === 'left' ? 'Left' : 'Right'} hand keys for ${chord}`}
            marks={voicing.notes.map((note, i) => ({
              note,
              finger: voicing.fingers[i],
              active: playing,
            }))}
            className="w-full max-w-lg"
          />
        )}
      </div>
      <BeatCount beatsPerBar={BEATS} active={inBar} />
      <PlayerControls />
    </div>
  );
}
