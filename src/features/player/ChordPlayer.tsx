import { useMemo } from 'react';
import { useBeat, useTrack } from '../../audio/hooks.ts';
import { trackLength, type Track } from '../../audio/track.ts';
import { BeatCount } from '../../diagrams/BeatCount.tsx';
import { describeVoicing } from '../../diagrams/describe.ts';
import { Timeline } from '../../diagrams/Timeline.tsx';
import { shapeNotes } from '../../music/guitar.ts';
import { usePreferences, type Instrument } from '../../storage/preferences.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';
import { shapeOf, voicingOf } from '../chords.ts';
import { NowChord } from './NowChord.tsx';
import { PlayerLayout } from './PlayerLayout.tsx';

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

  return (
    <PlayerLayout count={<BeatCount beatsPerBar={BEATS} active={inBar} />}>
      <Timeline
        items={chords.map((label, i) => ({ beat: i * BEATS, length: BEATS, label }))}
        length={trackLength(track)}
        beatsPerBar={BEATS}
        beat={beat ?? 0}
        started={beat !== null}
        loop
        description={`Chords in order: ${chords.join(', ')}`}
        className="w-full short:mx-auto short:max-w-84"
      />
      <NowChord
        chord={chord}
        next={next}
        countingIn={beat !== null && beat < 0}
        sounding={playing && (instrument === 'piano' || inBar === 0)}
        guitar={
          instrument === 'guitar'
            ? {
                shape: shapeOf(chord),
                nextShape: shapeOf(next),
                progress: reduced ? 0 : Math.max(0, (at % BEATS) - (BEATS - 1)),
                leftHanded,
              }
            : undefined
        }
        piano={
          instrument === 'piano'
            ? {
                ...voicingOf(chord, hand),
                from: hand === 'left' ? 'C3' : 'C4',
                to: hand === 'left' ? 'B3' : 'E5',
                description: describeVoicing(voicingOf(chord, hand)),
              }
            : undefined
        }
      />
    </PlayerLayout>
  );
}
