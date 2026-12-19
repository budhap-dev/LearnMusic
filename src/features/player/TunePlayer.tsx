import { useMemo } from 'react';
import type { Tune } from '../../../content/schema.ts';
import { useBeat, useTrack } from '../../audio/hooks.ts';
import { eventAt, trackLength, type Track } from '../../audio/track.ts';
import { BeatCount } from '../../diagrams/BeatCount.tsx';
import { Fretboard } from '../../diagrams/Fretboard.tsx';
import { Keyboard } from '../../diagrams/Keyboard.tsx';
import { Timeline } from '../../diagrams/Timeline.tsx';
import { midi, pitchClass } from '../../music/notes.ts';
import { usePreferences, type Instrument } from '../../storage/preferences.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';
import { ScoreStrip } from '../score/ScoreStrip.tsx';
import { PlayerLayout } from './PlayerLayout.tsx';

interface Props {
  tune: Tune;
  bars?: [number, number];
  bpm: number;
  instrument: Instrument;
  /** Shows the written music in place of the simple timeline. */
  score?: { songKey: string; timeSignature: string };
}

/** The notes of some bars, without the rests, with the beat each one starts on. */
function cut({ notes, beatsPerBar }: Tune, bars?: [number, number]) {
  const from = bars ? (bars[0] - 1) * beatsPerBar : 0;
  const to = bars ? bars[1] * beatsPerBar : Infinity;
  let beat = 0;
  return notes.flatMap(({ note, ...rest }) => {
    const start = beat;
    beat += rest.length;
    return note && start >= from && start < to ? [{ ...rest, note, beat: start - from }] : [];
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
  const inBar = (b: number) => Math.floor(((b % tune.beatsPerBar) + tune.beatsPerBar) % tune.beatsPerBar);

  const description = `Notes in order: ${notes.map(({ note }) => pitchClass(note)).join(', ')}`;
  const timeline = (
    <Timeline
      items={notes.map(({ beat: start, length, note }) => ({ beat: start, length, label: pitchClass(note) }))}
      length={trackLength(track)}
      beatsPerBar={tune.beatsPerBar}
      beat={beat ?? 0}
      started={beat !== null}
      loop
      description={description}
      className="w-full short:mx-auto short:max-w-84"
    />
  );

  return (
    <PlayerLayout count={<BeatCount beatsPerBar={tune.beatsPerBar} active={beat === null ? null : inBar(beat)} />}>
      {score ? (
        <ScoreStrip
          {...score}
          tune={tune}
          bars={bars}
          instrument={instrument}
          beat={beat}
          description={description}
          fallback={timeline}
        />
      ) : (
        timeline
      )}
      {instrument === 'guitar' ? (
        <Fretboard
          leftHanded={leftHanded}
          description="Where to put your fingers for each note"
          notes={distinct(
            notes.flatMap(({ guitar }) => (guitar ? [guitar] : [])),
            ({ string, fret }) => `${string}-${fret}`,
          ).map((place) => ({
            ...place,
            active: now?.guitar?.string === place.string && now.guitar.fret === place.fret,
          }))}
          className={`mx-auto w-full max-w-lg short:max-h-52 ${score ? 'short:hidden' : ''}`}
        />
      ) : (
        <Keyboard
          from="C4"
          to={notes.some(({ note }) => midi(note) > midi('G4')) ? 'C5' : 'G4'}
          description="Which key and finger to use for each note"
          marks={distinct(notes, ({ note }) => note).map(({ note, pianoFinger }) => ({
            note,
            finger: pianoFinger,
            active: now?.note === note,
          }))}
          className={`mx-auto w-full max-w-sm short:max-h-52 ${score ? 'short:hidden' : ''}`}
        />
      )}
    </PlayerLayout>
  );
}
