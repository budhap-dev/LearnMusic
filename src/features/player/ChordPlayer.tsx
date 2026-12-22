import { useMemo } from 'react';
import { useTrack } from '../../audio/hooks.ts';
import type { Track } from '../../audio/track.ts';
import { shapeNotes } from '../../music/guitar.ts';
import { isPicking } from '../../music/picking.ts';
import type { Instrument } from '../../storage/preferences.ts';
import { keysFor } from '../../music/piano.ts';
import { shapeOf, voicingOf } from '../chords.ts';
import { ChordScreen } from './ChordScreen.tsx';
import { PlayerControls } from './PlayerControls.tsx';
import { brokenEvents, eventsFor, pickingEvents, rhythm, withCapo, withQuietBars, type RhythmId } from './rhythm.ts';

interface Props {
  chords: string[];
  /** On piano. `both` is the chord in the right hand and its bass note in the left. */
  hand: 'left' | 'right' | 'both';
  /** On piano, the right hand's inversion of each chord. */
  inversions?: readonly number[];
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
  inversions = [],
  bpm,
  instrument,
  rhythm: rhythmId,
  beatsPerBar,
  capo,
  quietBars,
}: Props) {
  const guitar = instrument === 'guitar';
  const track = useMemo<Track>(() => {
    const bars = chords.map((chord, bar) =>
      guitar
        ? { notes: withCapo(shapeNotes(shapeOf(chord).frets), capo) }
        : {
            notes: voicingOf(chord, hand === 'left' ? 'left' : 'right', inversions[bar]).notes,
            bass: hand === 'both' ? voicingOf(chord, 'left').notes[0] : undefined,
          },
    );
    const events =
      guitar && isPicking(rhythmId)
        ? pickingEvents(chords.map(shapeOf), rhythmId, beatsPerBar, capo)
        : !guitar && rhythmId === 'broken'
          ? brokenEvents(bars, beatsPerBar)
          : eventsFor(bars, rhythm(rhythmId, beatsPerBar), beatsPerBar, guitar);
    return { instrument, beatsPerBar, events: withQuietBars(events, quietBars, beatsPerBar), quietBars };
  }, [instrument, guitar, chords, hand, inversions, rhythmId, beatsPerBar, capo, quietBars]);
  useTrack(track, bpm);

  const right = (chord: string, bar: number) => voicingOf(chord, hand === 'left' ? 'left' : 'right', inversions[bar]);
  const [from, to] = guitar
    ? ['C4', 'E5']
    : keysFor(
        chords.flatMap((chord, bar) => right(chord, bar).notes),
        hand === 'left' ? 'C3' : 'C4',
        hand === 'left' ? 'B3' : 'E5',
      );
  return (
    <ChordScreen
      track={track}
      bars={chords}
      rhythm={rhythmId}
      piano={
        guitar
          ? undefined
          : {
              handOf: right,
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
