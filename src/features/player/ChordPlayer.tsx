import { useMemo } from 'react';
import { useTrack } from '../../audio/hooks.ts';
import type { Track } from '../../audio/track.ts';
import { shapeNotes } from '../../music/guitar.ts';
import { isPicking } from '../../music/picking.ts';
import type { Instrument } from '../../storage/preferences.ts';
import { shapeOf, voicingOf } from '../chords.ts';
import { ChordScreen } from './ChordScreen.tsx';
import { PlayerControls } from './PlayerControls.tsx';
import { eventsFor, pickingEvents, rhythm, withCapo, withQuietBars, type RhythmId } from './rhythm.ts';

interface Props {
  chords: string[];
  /** On piano. `both` is the chord in the right hand and its bass note in the left. */
  hand: 'left' | 'right' | 'both';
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
  const guitar = instrument === 'guitar';
  const track = useMemo<Track>(() => {
    const bars = chords.map((chord) => ({
      notes: guitar
        ? withCapo(shapeNotes(shapeOf(chord).frets), capo)
        : hand === 'both'
          ? [...voicingOf(chord, 'left').notes, ...voicingOf(chord, 'right').notes]
          : voicingOf(chord, hand).notes,
    }));
    const events =
      guitar && isPicking(rhythmId)
        ? pickingEvents(chords.map(shapeOf), rhythmId, beatsPerBar, capo)
        : eventsFor(bars, rhythm(rhythmId, beatsPerBar), beatsPerBar, guitar);
    return { instrument, beatsPerBar, events: withQuietBars(events, quietBars, beatsPerBar), quietBars };
  }, [instrument, guitar, chords, hand, rhythmId, beatsPerBar, capo, quietBars]);
  useTrack(track, bpm);

  const [from, to] = hand === 'left' ? ['C3', 'B3'] : ['C4', 'E5'];
  return (
    <ChordScreen
      track={track}
      bars={chords}
      rhythm={rhythmId}
      piano={
        guitar
          ? undefined
          : {
              handOf: (chord) => voicingOf(chord, hand === 'left' ? 'left' : 'right'),
              from,
              to,
              bassOf: hand === 'both' ? (chord) => voicingOf(chord, 'left').notes[0]! : undefined,
              bassFingerOf: (chord) => voicingOf(chord, 'left').fingers[0]!,
            }
      }
      note={
        quietBars.length > 0
          ? ({ bar, playing }) =>
              playing && quietBars.includes(bar + 1) ? 'Quiet bar: keep playing!' : 'Play with the sound'
          : capo > 0
            ? () => `Capo on fret ${capo}`
            : undefined
      }
      controls={<PlayerControls />}
    />
  );
}
