import { useMemo } from 'react';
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
import { PlayerControls } from './PlayerControls.tsx';
import { PlayerLayout } from './PlayerLayout.tsx';
import { filled, Stage } from './Stage.tsx';

interface Props {
  tune: Tune;
  bars?: [number, number];
  bpm: number;
  instrument: Instrument;
  /** Shows the written music in place of the lane. */
  score?: { songKey: string; timeSignature: string };
}

/** The notes of some bars, without the rests, with the beat each one starts on. */
function cut({ notes, beatsPerBar }: Tune, bars?: [number, number]) {
  const from = bars ? (bars[0] - 1) * beatsPerBar : 0;
  const to = bars ? bars[1] * beatsPerBar : Infinity;
  const close = 1e-4; // Triplets do not add up exactly.
  let beat = 0;
  return notes.flatMap(({ note, ...rest }) => {
    const start = beat;
    beat += rest.length;
    if (!note || start < from - close || start >= to - close) return [];
    // A note held over the end of these bars is cut there.
    return [{ ...rest, note, beat: start - from, length: Math.min(rest.length, to - start) }];
  });
}

/** One of each thing, in the order first seen. */
const distinct = <T,>(items: T[], key: (item: T) => unknown) =>
  items.filter((item, i) => items.findIndex((other) => key(other) === key(item)) === i);

/** A melody to play along with: what comes next, and where to put your fingers now. */
export function TunePlayer({ tune, bars, bpm, instrument, score }: Props) {
  const leftHanded = usePreferences().guitarHand === 'left';
  const reduced = useReducedMotion();
  const notes = useMemo(() => cut(tune, bars), [tune, bars]);
  const track = useMemo<Track>(
    () => ({
      instrument,
      beatsPerBar: tune.beatsPerBar,
      events: notes.map(({ beat, length, note }) => ({ beat, length, notes: [note] })),
    }),
    [instrument, tune, notes],
  );
  useTrack(track, bpm);

  // With reduced motion the picture steps from half-beat to half-beat.
  const beat = useBeat((b) => (b === null ? null : reduced ? Math.floor(b * 2) / 2 : b));
  const index = beat === null ? -1 : eventAt(notes, beat);
  const now = notes[index];

  // As few keys and frets as the notes need, so that each one is large.
  const pitches = notes.map(({ note }) => midi(note));
  const low = Math.min(midi('C4'), Math.floor(Math.min(...pitches) / 12) * 12);
  const high = Math.max(...pitches);
  const top = high <= midi('G4') ? 'G4' : noteFromMidi(Math.ceil(high / 12) * 12);
  const frets = Math.max(4, ...notes.map(({ guitar }) => guitar?.fret ?? 0));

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
    <PlayerLayout controls={<PlayerControls />}>
      {score && (
        <ScoreStrip
          {...score}
          tune={tune}
          bars={bars}
          instrument={instrument}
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
                notes.flatMap(({ guitar }) => (guitar ? [guitar] : [])),
                ({ string, fret }) => `${string}-${fret}`,
              ).map((place) => ({
                ...place,
                active: now?.guitar?.string === place.string && now.guitar.fret === place.fret,
              }))}
              className={filled}
            />
          ) : (
            <Keys
              from={noteFromMidi(low)}
              to={top}
              box={box}
              description="Which key and finger to use for each note"
              marks={distinct(notes, ({ note }) => note).map(({ note, pianoFinger }) => ({
                note,
                finger: pianoFinger,
                active: now?.note === note,
              }))}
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
