import { useMemo } from 'react';
import { useBeat, useTrack } from '../../audio/hooks.ts';
import { eventAt, trackLength, type Track } from '../../audio/track.ts';
import { BeatCount } from '../../diagrams/BeatCount.tsx';
import { describeVoicing } from '../../diagrams/describe.ts';
import { Timeline } from '../../diagrams/Timeline.tsx';
import { shapeNotes } from '../../music/guitar.ts';
import { isPicking, pluckedAt } from '../../music/picking.ts';
import { usePreferences, type Instrument } from '../../storage/preferences.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';
import { shapeOf, voicingOf } from '../chords.ts';
import { BarPattern } from './BarPattern.tsx';
import { NowChord } from './NowChord.tsx';
import { PlayerLayout } from './PlayerLayout.tsx';
import { eventsFor, pickingEvents, rhythm, withCapo, withQuietBars, type RhythmId } from './rhythm.ts';

interface Props {
  chords: string[];
  hand: 'left' | 'right';
  bpm: number;
  instrument: Instrument;
  rhythm: RhythmId;
  beatsPerBar: number;
  capo: number;
  /** Bars with no sound, counted from 1. */
  quietBars: number[];
}

/** One chord a bar, to play in a rhythm while counting. */
export function ChordPlayer({
  chords,
  hand,
  bpm,
  instrument,
  rhythm: rhythmId,
  beatsPerBar,
  capo,
  quietBars,
}: Props) {
  const leftHanded = usePreferences().guitarHand === 'left';
  const reduced = useReducedMotion();
  const guitar = instrument === 'guitar';
  const picking = guitar && isPicking(rhythmId) ? rhythmId : null;
  const track = useMemo<Track>(() => {
    const bars = chords.map((chord) => ({
      notes: guitar ? withCapo(shapeNotes(shapeOf(chord).frets), capo) : voicingOf(chord, hand).notes,
    }));
    const events = picking
      ? pickingEvents(chords.map(shapeOf), picking, beatsPerBar, capo)
      : eventsFor(bars, rhythm(rhythmId, beatsPerBar), beatsPerBar, guitar);
    return { instrument, beatsPerBar, events: withQuietBars(events, quietBars, beatsPerBar), quietBars };
  }, [instrument, guitar, chords, hand, rhythmId, picking, beatsPerBar, capo, quietBars]);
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
  const lit = !guitar || picking || (event && at - event.beat < (rhythmId === 'hold' ? 1 : 0.5));
  const sounding = Boolean(event?.notes.length && event.touch !== 'mute' && lit);
  const quiet = playing && quietBars.includes(bar + 1);

  return (
    <PlayerLayout
      count={
        rhythmId === 'hold' ? (
          <BeatCount beatsPerBar={beatsPerBar} active={inBar === null ? null : Math.floor(inBar)} />
        ) : (
          <BarPattern
            id={rhythmId}
            beatsPerBar={beatsPerBar}
            inBar={playing ? inBar : null}
            shape={guitar ? shapeOf(chord) : undefined}
          />
        )
      }
    >
      {capo > 0 && <p className="text-right font-bold">Capo on fret {capo}</p>}
      {quietBars.length > 0 && (
        <p className="text-center text-lg font-bold">{quiet ? 'Quiet bar: keep playing!' : 'Play with the sound'}</p>
      )}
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
                strings: picking ? pluckedAt(picking, beatsPerBar, inBar ?? 0, shapeOf(chord).frets) : undefined,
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
