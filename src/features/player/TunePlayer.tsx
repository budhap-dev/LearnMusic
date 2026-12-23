import { useMemo, type ReactNode } from 'react';
import type { Tune } from '../../../content/schema.ts';
import { useBeat, useTrack } from '../../audio/hooks.ts';
import { eventAt, trackLength, type Track } from '../../audio/track.ts';
import { Fretboard } from '../../diagrams/Fretboard.tsx';
import { Keys } from '../../diagrams/Keys.tsx';
import { Lane } from '../../diagrams/Lane.tsx';
import { midi, noteFromMidi, pitchClass } from '../../music/notes.ts';
import { usePreferences, type Instrument } from '../../storage/preferences.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';
import { ScoreStrip } from '../score/ScoreStrip.tsx';
import { cut, cutLeft, type Hands } from './melody.ts';
import { PlayerControls } from './PlayerControls.tsx';
import { PlayerLayout } from './PlayerLayout.tsx';
import { filled, Stage } from './Stage.tsx';

interface Props {
  tune: Tune;
  bars?: [number, number];
  bpm: number;
  instrument: Instrument;
  /** On piano, the hand or hands to play. The tune must have a left hand for `left` and `both`. */
  hands?: Hands;
  /** Shows the written music in place of the lane. */
  score?: { songKey: string; timeSignature: string };
  /**
   * The student plays at their own pace, and the app waits on this note, counted without rests,
   * in place of following the clock. Past the last note, nothing is lit.
   */
  waitingOn?: number;
  /** Take the place of Play and speed, which have nothing to do while the app waits. */
  controls?: ReactNode;
}

/** One of each thing, in the order first seen. */
const distinct = <T,>(items: T[], key: (item: T) => unknown) =>
  items.filter((item, i) => items.findIndex((other) => key(other) === key(item)) === i);

/** A melody to play along with: what comes next, and where to put your fingers now. */
export function TunePlayer({ tune, bars, bpm, instrument, hands = 'right', score, waitingOn, controls }: Props) {
  const leftHanded = usePreferences().guitarHand === 'left';
  const reduced = useReducedMotion();
  const piano = instrument === 'piano';
  const melody = useMemo(() => cut(tune, bars), [tune, bars]);
  const bass = useMemo(() => (piano && hands !== 'right' ? cutLeft(tune, bars) : []), [piano, hands, tune, bars]);
  // The notes that the lane names, and that the student follows: the left hand's when it plays alone.
  const notes = bass.length > 0 && hands === 'left' ? bass : melody;
  const both = bass.length > 0 && hands === 'both';
  const track = useMemo<Track>(() => {
    const events = (list: { beat: number; length: number; note: string }[], hand?: 'left' | 'right') =>
      list.map(({ beat, length, note }) => ({ beat, length, notes: [note], hand }));
    return {
      instrument,
      beatsPerBar: tune.beatsPerBar,
      // Each hand stops only its own notes, so that a long one in the other hand rings on.
      events: both
        ? [...events(melody, 'right'), ...events(bass, 'left')].sort((a, b) => a.beat - b.beat)
        : events(notes),
    };
  }, [instrument, tune, notes, melody, bass, both]);
  useTrack(track, bpm);

  // With reduced motion the picture steps from half-beat to half-beat.
  const clock = useBeat((b) => (b === null ? null : reduced ? Math.floor(b * 2) / 2 : b));
  const beat = waitingOn === undefined ? clock : (notes[waitingOn]?.beat ?? null);
  const index = beat === null ? -1 : eventAt(notes, beat);
  const now = notes[index];
  const nowPlace = now && 'guitar' in now ? now.guitar : undefined;
  const nowLow = both && beat !== null ? bass[eventAt(bass, beat)] : undefined;

  // As few keys and frets as the notes need, so that each one is large.
  const pitches = [...notes, ...(both ? bass : [])].map(({ note }) => midi(note));
  const low = Math.min(midi('C4'), Math.floor(Math.min(...pitches) / 12) * 12);
  const high = Math.max(...pitches);
  const top = high <= midi('G4') ? 'G4' : noteFromMidi(Math.ceil(high / 12) * 12);
  const frets = Math.max(4, ...melody.map(({ guitar }) => guitar?.fret ?? 0));

  const description = `Notes in order: ${notes.map(({ note }) => pitchClass(note)).join(', ')}`;
  const lane = (
    <Lane
      items={notes.map(({ beat: start, length, note }) => ({ beat: start, length, label: pitchClass(note) }))}
      length={trackLength(track)}
      beatsPerBar={tune.beatsPerBar}
      beat={beat}
      description={description}
    />
  );

  return (
    <PlayerLayout controls={controls ?? <PlayerControls />}>
      {score && (
        <ScoreStrip
          {...score}
          tune={tune}
          bars={bars}
          instrument={instrument}
          hands={piano ? hands : undefined}
          beat={beat}
          description={description}
          fallback={lane}
        />
      )}
      {/* Held sideways, a phone has no room for the neck as well as the written music. */}
      <Stage className={score ? 'short:hidden' : ''}>
        {(box) =>
          instrument === 'guitar' ? (
            <Fretboard
              leftHanded={leftHanded}
              frets={frets}
              length={box.width}
              breadth={box.height}
              description="Where to put your fingers for each note"
              notes={distinct(
                melody.flatMap(({ guitar }) => (guitar ? [guitar] : [])),
                ({ string, fret }) => `${string}-${fret}`,
              ).map((place) => ({
                ...place,
                active: nowPlace?.string === place.string && nowPlace.fret === place.fret,
              }))}
              className={filled}
            />
          ) : (
            <Keys
              from={noteFromMidi(low)}
              to={top}
              box={box}
              description="Which key and finger to use for each note"
              marks={[
                ...(notes === bass ? [] : distinct(melody, ({ note }) => note)).map(({ note, pianoFinger }) => ({
                  note,
                  finger: pianoFinger,
                  hand: both ? ('right' as const) : undefined,
                  active: now?.note === note,
                })),
                ...distinct(bass, ({ note }) => note).map(({ note, finger }) => ({
                  note,
                  finger,
                  hand: 'left' as const,
                  active: (both ? nowLow : now)?.note === note,
                })),
              ]}
              className={filled}
            />
          )
        }
      </Stage>
      {/* Written music has its own place for the notes, so the lane only counts. */}
      {score ? <Lane length={trackLength(track)} beatsPerBar={tune.beatsPerBar} beat={beat} /> : lane}
    </PlayerLayout>
  );
}
