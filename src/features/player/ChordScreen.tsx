import type { ReactNode } from 'react';
import { useBeat } from '../../audio/hooks.ts';
import { eventAt, trackLength, type Track } from '../../audio/track.ts';
import { ChordDiagram } from '../../diagrams/ChordDiagram.tsx';
import { describeVoicing } from '../../diagrams/describe.ts';
import { Keys, type KeyMark } from '../../diagrams/Keys.tsx';
import { Lane } from '../../diagrams/Lane.tsx';
import { parseChord } from '../../music/chords.ts';
import { isPicking, pluckedAt } from '../../music/picking.ts';
import { pitchClass } from '../../music/notes.ts';
import { usePreferences } from '../../storage/preferences.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';
import { findShape } from '../chords.ts';
import { NowChord } from './NowChord.tsx';
import { PlayerLayout } from './PlayerLayout.tsx';
import { barPattern, type RhythmId } from './rhythm.ts';
import { filled, Stage } from './Stage.tsx';

export interface Hand {
  hand: 'left' | 'right';
  notes: string[];
  fingers: readonly number[];
}

/** What is being played. The bar counts from 0, and is the first one when stopped. */
export interface Moment {
  bar: number;
  /** How much of the bar has passed, in beats. */
  inBar: number;
  playing: boolean;
}

interface Props {
  track: Track;
  /** The chord of each bar. */
  bars: string[];
  rhythm: RhythmId;
  /** On piano, how to play a chord, the lowest and highest keys, and a note for the left hand. */
  piano?: {
    /** The bar counts from 0, for a chord that comes back in another inversion. */
    handOf: (chord: string, bar: number) => Hand;
    from: string;
    to: string;
    bassOf?: (chord: string) => string;
    /** The left hand's finger, where a lesson gives one. */
    bassFingerOf?: (chord: string) => number;
  };
  /** A song has the whole screen. */
  page?: boolean;
  head?: ReactNode;
  parts?: (now: Moment) => ReactNode;
  note?: (now: Moment) => ReactNode;
  /** A small choice under the next chord. */
  choice?: ReactNode;
  /** Beside the chord, where there is room. */
  choices?: ReactNode;
  controls: ReactNode;
}

/** One chord a bar: its name, where the fingers go, and the lane with the rhythm. */
export function ChordScreen({ track, bars, rhythm, piano, page, head, parts, note, choice, choices, controls }: Props) {
  const leftHanded = usePreferences().guitarHand === 'left';
  const reduced = useReducedMotion();
  const { beatsPerBar, events } = track;

  // With reduced motion the pictures step from half-beat to half-beat.
  const beat = useBeat((b) => (b === null ? null : reduced ? Math.floor(b * 2) / 2 : b));
  const playing = beat !== null && beat >= 0;
  const at = Math.max(0, beat ?? 0);
  const inBar = at % beatsPerBar;
  const bar = Math.floor(at / beatsPerBar) % bars.length;
  const chord = bars[bar]!;
  const next = bars[(bar + 1) % bars.length]!;
  const moment = { bar, inBar, playing };

  // Strings light up for a moment at each strum. Picked strings and piano keys stay lit.
  const picking = !piano && isPicking(rhythm) ? rhythm : null;
  const event = playing ? events[eventAt(events, at)] : undefined;
  const lit = piano || picking || (event && at - event.beat < (rhythm === 'hold' ? 1 : 0.5));
  const sounding = Boolean(event?.notes.length && event.touch !== 'mute' && lit);

  const shape = piano ? undefined : findShape(chord);
  const strings = picking ? pluckedAt(picking, beatsPerBar, inBar, shape!.frets) : [6, 5, 4, 3, 2, 1];
  const bass = piano?.bassOf?.(chord);

  return (
    <PlayerLayout
      page={page}
      head={head}
      parts={parts?.(moment)}
      controls={controls}
      now={
        <NowChord
          chord={chord}
          next={next}
          nextShape={piano ? undefined : findShape(next)}
          leftHanded={leftHanded}
          countingIn={beat !== null && beat < 0}
          large={page}
          note={note?.(moment)}
          choice={choice}
          bass={
            bass && (
              <p className="flex items-baseline gap-2">
                Left hand <span className="font-heading text-xl font-extrabold">{pitchClass(bass)}</span>
              </p>
            )
          }
        >
          {choices}
        </NowChord>
      }
    >
      <Stage height={page ? 'grow' : undefined}>
        {(box, wide) => {
          if (shape) {
            return (
              <ChordDiagram
                shape={shape}
                next={findShape(next)}
                progress={reduced ? 0 : Math.max(0, inBar - (beatsPerBar - 1))}
                activeStrings={sounding ? strings.filter((string) => shape.frets[6 - string] !== 'x') : []}
                leftHanded={leftHanded}
                sideways={wide}
                frets={wide ? 5 : 4}
                length={wide ? box.width : box.height}
                breadth={wide ? box.height : box.width}
                className={filled}
              />
            );
          }
          if (!piano) {
            return (
              <p className="ground grid size-full place-content-center rounded-none p-4 text-center text-lg">
                The app has no picture of {chord} yet. Its notes are {parseChord(chord).notes.join(', ')}.
              </p>
            );
          }
          const hand = piano.handOf(chord, bar);
          const marks: KeyMark[] = hand.notes.map((name, i) => ({ note: name, finger: hand.fingers[i], active: sounding }));
          // The left hand's key is an octave lower. There is room for it on a wide screen only.
          const both = bass !== undefined && box.width >= 640;
          if (both) {
            marks.forEach((mark) => (mark.hand = 'right'));
            marks.push({ note: bass, finger: piano.bassFingerOf?.(chord), hand: 'left', active: sounding });
          }
          return (
            <Keys
              from={both ? 'C3' : piano.from}
              to={piano.to}
              box={box}
              description={describeVoicing(hand) + (both ? ` Left hand: ${pitchClass(bass)}.` : '')}
              marks={marks}
              className={filled}
            />
          );
        }}
      </Stage>
      <Lane
        items={bars.map((label, i) => ({ beat: i * beatsPerBar, length: beatsPerBar, label }))}
        length={trackLength(track)}
        beatsPerBar={beatsPerBar}
        beat={beat}
        pattern={barPattern(rhythm, beatsPerBar, shape, !piano)}
        description={`Chords in order: ${bars.join(', ')}`}
      />
    </PlayerLayout>
  );
}
