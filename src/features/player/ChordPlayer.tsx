import { useMemo } from 'react';
import { useBeat, useTrack } from '../../audio/hooks.ts';
import { eventAt, trackLength, type Track } from '../../audio/track.ts';
import { BeatCount } from '../../diagrams/BeatCount.tsx';
import { describeVoicing } from '../../diagrams/describe.ts';
import { Timeline } from '../../diagrams/Timeline.tsx';
import { StrumPattern } from '../../diagrams/StrumPattern.tsx';
import { shapeNotes } from '../../music/guitar.ts';
import { usePreferences, type Instrument } from '../../storage/preferences.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';
import { shapeOf, voicingOf } from '../chords.ts';
import { NowChord } from './NowChord.tsx';
import { PlayerLayout } from './PlayerLayout.tsx';
import { eventsFor, rhythm, withCapo, type RhythmId } from './rhythm.ts';

interface Props {
  chords: string[];
  hand: 'left' | 'right';
  bpm: number;
  instrument: Instrument;
  rhythm: RhythmId;
  beatsPerBar: number;
  capo: number;
}

/** One chord a bar, to play in a rhythm while counting. */
export function ChordPlayer({ chords, hand, bpm, instrument, rhythm: rhythmId, beatsPerBar, capo }: Props) {
  const leftHanded = usePreferences().guitarHand === 'left';
  const reduced = useReducedMotion();
  const guitar = instrument === 'guitar';
  const steps = useMemo(() => rhythm(rhythmId, beatsPerBar), [rhythmId, beatsPerBar]);
  const track = useMemo<Track>(() => {
    const bars = chords.map((chord) => ({
      notes: guitar ? withCapo(shapeNotes(shapeOf(chord).frets), capo) : voicingOf(chord, hand).notes,
    }));
    return { instrument, beatsPerBar, events: eventsFor(bars, steps, beatsPerBar, guitar) };
  }, [instrument, guitar, chords, hand, steps, beatsPerBar, capo]);
  useTrack(track, bpm);

  const beat = useBeat((b) => (b === null ? null : reduced ? Math.floor(b * 2) / 2 : b));
  const at = Math.max(0, beat ?? 0);
  const bar = Math.floor(at / beatsPerBar) % chords.length;
  const chord = chords[bar]!;
  const next = chords[(bar + 1) % chords.length]!;
  const playing = beat !== null && beat >= 0;
  const inBar = beat === null ? null : ((beat % beatsPerBar) + beatsPerBar) % beatsPerBar;
  // Strings light up for a moment at each strum. Piano keys stay lit while they are held.
  const event = playing ? track.events[eventAt(track.events, at)] : undefined;
  const sounding = event !== undefined && event.touch !== 'mute' && (!guitar || at - event.beat < (rhythmId === 'hold' ? 1 : 0.5));

  return (
    <PlayerLayout
      count={
        rhythmId === 'hold' ? (
          <BeatCount beatsPerBar={beatsPerBar} active={inBar === null ? null : Math.floor(inBar)} />
        ) : (
          <StrumPattern
            steps={steps}
            beatsPerBar={beatsPerBar}
            active={playing ? Math.floor((inBar! / beatsPerBar) * steps.length) : null}
            name={guitar ? 'Strumming pattern' : 'Rhythm'}
            className="mx-auto h-20 w-full max-w-sm short:h-14"
          />
        )
      }
    >
      {capo > 0 && <p className="text-right font-bold">Capo on fret {capo}</p>}
      <Timeline
        items={chords.map((label, i) => ({ beat: i * beatsPerBar, length: beatsPerBar, label }))}
        length={trackLength(track)}
        beatsPerBar={beatsPerBar}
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
        sounding={sounding}
        guitar={
          instrument === 'guitar'
            ? {
                shape: shapeOf(chord),
                nextShape: shapeOf(next),
                progress: reduced ? 0 : Math.max(0, (at % beatsPerBar) - (beatsPerBar - 1)),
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
