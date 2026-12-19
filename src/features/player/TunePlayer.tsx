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
import { PlayerControls } from './PlayerControls.tsx';

interface Props {
  tune: Tune;
  bars?: [number, number];
  bpm: number;
  instrument: Instrument;
}

/** The notes of some bars, with the beat each one starts on. */
function cut({ notes, beatsPerBar }: Tune, bars?: [number, number]) {
  const from = bars ? (bars[0] - 1) * beatsPerBar : 0;
  const to = bars ? bars[1] * beatsPerBar : Infinity;
  let beat = 0;
  return notes.flatMap((note) => {
    const start = beat;
    beat += note.length;
    return start >= from && start < to ? [{ ...note, beat: start - from }] : [];
  });
}

/** One of each thing, in the order first seen. */
const distinct = <T,>(items: T[], key: (item: T) => unknown) =>
  items.filter((item, i) => items.findIndex((other) => key(other) === key(item)) === i);

/** A melody to play along with: what comes next, and where to put your fingers now. */
export function TunePlayer({ tune, bars, bpm, instrument }: Props) {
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

  return (
    <div className="space-y-3">
      <Timeline
        items={notes.map(({ beat: start, length, note }) => ({ beat: start, length, label: pitchClass(note) }))}
        length={trackLength(track)}
        beatsPerBar={tune.beatsPerBar}
        beat={beat ?? 0}
        started={beat !== null}
        loop
        description={`Notes in order: ${notes.map(({ note }) => pitchClass(note)).join(', ')}`}
        className="w-full"
      />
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
          className="mx-auto w-full max-w-lg"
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
          className="mx-auto w-full max-w-sm"
        />
      )}
      <BeatCount beatsPerBar={tune.beatsPerBar} active={beat === null ? null : inBar(beat)} />
      <p aria-live="polite" className="min-h-6 text-center font-semibold">
        {beat !== null && beat < 0 && 'Get ready…'}
      </p>
      <PlayerControls />
    </div>
  );
}
