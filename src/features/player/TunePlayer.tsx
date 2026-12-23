import { useMemo, type ReactNode } from 'react';
import type { Tune } from '../../../content/schema.ts';
import { useBeat, useTrack } from '../../audio/hooks.ts';
import { eventAt, trackLength, type Track } from '../../audio/track.ts';
import { Fretboard } from '../../diagrams/Fretboard.tsx';
import { Keys } from '../../diagrams/Keys.tsx';
import { Lane } from '../../diagrams/Lane.tsx';
import { isBlackKey, midi, noteFromMidi, pitchClass } from '../../music/notes.ts';
import { useMedia } from '../../app/useMedia.ts';
import { usePreferences, type Instrument } from '../../storage/preferences.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';
import { ScoreStrip } from '../score/ScoreStrip.tsx';
import { cut, cutLeft, forPiano, type Hands } from './melody.ts';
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
export function TunePlayer({ tune: given, bars, bpm, instrument, hands = 'right', score, waitingOn, controls }: Props) {
  const leftHanded = usePreferences().guitarHand === 'left';
  const reduced = useReducedMotion();
  const piano = instrument === 'piano';
  const tune = useMemo(() => (piano ? forPiano(given) : given), [piano, given]);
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

  // The left hand's note now, whether it plays alone or with the right.
  const lowNow = both ? nowLow : notes === bass ? now : undefined;

  // Both hands need the keys of both. On a phone they would be too narrow to read, so there the
  // keys show the right hand, and the left hand's note is in words, as in a chord song.
  const roomy = useMedia('(min-width: 40rem)');
  const twoHands = both && roomy;
  const leftInWords = both && !roomy ? (nowLow ?? bass[0]) : undefined;

  // As few keys and frets as the notes need, so that each one is large.
  const pitches = [...notes, ...(twoHands ? bass : [])].map(({ note }) => midi(note));
  const lowest = Math.min(...pitches);
  const high = Math.max(...pitches);
  // Two hands are far apart, so their keys start and end at the notes. One hand starts on a C.
  const from = twoHands
    ? noteFromMidi(isBlackKey(noteFromMidi(lowest)) ? lowest - 1 : lowest)
    : noteFromMidi(Math.min(midi('C4'), Math.floor(lowest / 12) * 12));
  const top = twoHands
    ? noteFromMidi(isBlackKey(noteFromMidi(high)) ? high + 1 : high)
    : high <= midi('G4')
      ? 'G4'
      : noteFromMidi(Math.ceil(high / 12) * 12);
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
              from={from}
              to={top}
              box={box}
              description="Which key and finger to use for each note"
              marks={[
                // A key can be played with another finger later on. The lit key has the finger for now.
                ...(notes === bass ? [] : distinct(melody, ({ note }) => note)).map(({ note, pianoFinger }) => ({
                  note,
                  finger: now?.note === note && 'pianoFinger' in now ? now.pianoFinger : pianoFinger,
                  hand: twoHands ? ('right' as const) : undefined,
                  active: now?.note === note,
                })),
                ...distinct(both && !twoHands ? [] : bass, ({ note }) => note).map(({ note, finger }) => ({
                  note,
                  finger: lowNow?.note === note && 'finger' in lowNow ? lowNow.finger : finger,
                  hand: 'left' as const,
                  active: lowNow?.note === note,
                })),
              ]}
              className={filled}
            />
          )
        }
      </Stage>
      {leftInWords && (
        <p className="ground flex items-baseline gap-2 rounded-none px-4 py-1 font-bold short:hidden">
          Left hand <span className="font-heading text-xl font-extrabold">{pitchClass(leftInWords.note)}</span>
          {leftInWords.finger && <span className="font-semibold">finger {leftInWords.finger}</span>}
        </p>
      )}
      {/* Written music has its own place for the notes, so the lane only counts. */}
      {score ? <Lane length={trackLength(track)} beatsPerBar={tune.beatsPerBar} beat={beat} /> : lane}
    </PlayerLayout>
  );
}
