import type { CSSProperties, ReactNode } from 'react';
import type { GuitarShape } from '../../../content/schema.ts';
import { ChordBox } from '../../diagrams/ChordBox.tsx';
import { ChordName } from '../../diagrams/ChordName.tsx';

interface Props {
  chord: string;
  next: string;
  /** On guitar, the shape of the next chord. */
  nextShape?: GuitarShape;
  leftHanded: boolean;
  countingIn: boolean;
  /** Larger on a computer, when a song has the whole screen. */
  large?: boolean;
  /** One line about how to play, such as the capo. A large player says it elsewhere. */
  note?: ReactNode;
  /** On piano, the note for the left hand. */
  bass?: ReactNode;
  /** A small choice under the next chord, such as the capo. */
  choice?: ReactNode;
  children?: ReactNode;
}

/**
 * How wide a chord name is, counted in its own height. The letters get smaller only when the
 * name would push the next chord to another line, which would move everything below it.
 */
const widthOf = (name: string) =>
  ({ '--w': [1.05, 1.6, 2.05, 2.6][name.length - 1] ?? 2.9 }) as CSSProperties;

/** The chord to play now, large enough to read from a music stand, and the one after it. */
export function NowChord({ chord, next, nextShape, leftHanded, countingIn, large, note, bass, choice, children }: Props) {
  const same = next === chord;
  const nextUp = !countingIn && !same;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 short:gap-x-2 short:gap-y-0">
      <p
        style={widthOf(chord)}
        className={`grow text-[min(7.5rem,(100vw-12.5rem)/var(--w))] leading-none short:w-full short:text-[min(6.25rem,21dvh,11rem/var(--w))] ${
          large ? 'roomy:w-82 roomy:grow-0 roomy:text-[min(12.25rem,24dvh,20rem/var(--w))]' : ''
        }`}
      >
        {/* As tall as the largest name, so that nothing below moves when the chord changes. */}
        <span
          className={`flex h-30 items-center short:h-[min(6.25rem,21dvh)] ${large ? 'roomy:h-[min(12.25rem,24dvh)]' : ''}`}
        >
          <ChordName>{chord}</ChordName>
        </span>
      </p>
      <div className="short:contents">
        <p className="flex min-h-17 items-center justify-end gap-3 short:min-h-0 roomy:min-w-44 roomy:justify-start">
          <span className="sr-only">{countingIn ? 'Get ready…' : same ? 'Keep going' : `Next: ${next}`}</span>
          <span
            aria-hidden="true"
            style={widthOf(next)}
            className={`text-right short:flex short:items-baseline short:gap-2 ${large ? 'roomy:text-left' : ''}`}
          >
            <span className="block text-base font-semibold">{countingIn ? 'Get ready' : same ? 'Keep going' : 'Next'}</span>
            {nextUp && <ChordName className="block text-[min(2.25rem,4.5rem/var(--w))] short:text-2xl">{next}</ChordName>}
          </span>
          {nextShape && nextUp && <ChordBox shape={nextShape} leftHanded={leftHanded} className="w-20 short:hidden" />}
        </p>
        {choice && (
          <div className={`flex justify-end text-sm leading-tight short:text-[0.8125rem] ${large ? 'roomy:hidden' : ''}`}>{choice}</div>
        )}
      </div>
      {children}
      {(bass || note) && (
        <div
          className={`flex w-full flex-wrap items-baseline justify-between gap-x-4 font-bold short:w-auto short:text-sm ${large ? 'roomy:hidden' : ''}`}
        >
          {bass}
          {note && <p className={bass ? 'short:hidden' : ''}>{note}</p>}
        </div>
      )}
    </div>
  );
}
