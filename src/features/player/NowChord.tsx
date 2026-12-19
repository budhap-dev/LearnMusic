import type { GuitarShape } from '../../../content/schema.ts';
import { ChordDiagram } from '../../diagrams/ChordDiagram.tsx';
import { Keyboard } from '../../diagrams/Keyboard.tsx';

interface Props {
  chord: string;
  next: string;
  countingIn: boolean;
  /** Whether the chord's notes should be lit. */
  sounding: boolean;
  guitar?: {
    shape: GuitarShape;
    nextShape: GuitarShape;
    /** How far the fingers have moved to the next shape, from 0 to 1. */
    progress: number;
    leftHanded: boolean;
    /** The strings plucked now. Without it, the whole chord sounds. */
    strings?: number[];
  };
  piano?: {
    notes: string[];
    fingers: number[];
    from: string;
    to: string;
    description: string;
    /** Shown beside the keyboard when the left hand plays too. */
    bass?: string;
  };
}

/** The chord to play now, large enough to read from a music stand, and the one after it. */
export function NowChord({ chord, next, countingIn, sounding, guitar, piano }: Props) {
  const hint = countingIn ? 'Get ready…' : next === chord ? 'Keep going' : `Next: ${next}`;
  const size = chord.length > 6 ? 'text-4xl' : chord.length > 4 ? 'text-5xl' : 'text-6xl';

  if (guitar) {
    const { shape, nextShape, progress, leftHanded, strings = [6, 5, 4, 3, 2, 1] } = guitar;
    return (
      <div className="flex items-center justify-center gap-6">
        <p className="w-28 text-center">
          <span className={`block font-bold ${size}`}>{chord}</span>
          <span className="text-lg text-muted">{hint}</span>
        </p>
        <ChordDiagram
          shape={shape}
          next={nextShape}
          progress={progress}
          activeStrings={
            sounding ? strings.filter((string) => shape.frets[6 - string] !== 'x') : []
          }
          leftHanded={leftHanded}
          className="w-44 short:w-36"
        />
      </div>
    );
  }

  if (!piano) return null;
  return (
    <div className="flex flex-col items-center gap-2 short:grid short:grid-cols-[7rem_minmax(0,1fr)] short:gap-x-4">
      <p className="flex items-baseline gap-4 short:flex-col short:items-center short:gap-0">
        <span className={`font-bold ${size}`}>{chord}</span>
        <span className="text-lg text-muted">{hint}</span>
      </p>
      <Keyboard
        from={piano.from}
        to={piano.to}
        description={piano.description}
        marks={piano.notes.map((note, i) => ({
          note,
          finger: piano.fingers[i],
          active: sounding,
        }))}
        className="w-full max-w-lg short:col-start-2 short:row-span-2 short:row-start-1 short:max-h-44"
      />
      {piano.bass && (
        <p className="flex items-center gap-3 font-semibold short:flex-col short:gap-1">
          Left hand
          <span
            className={`grid h-11 min-w-14 place-items-center rounded-(--r-field) border-3 px-3 text-2xl font-bold ${
              sounding ? 'border-on-now bg-now text-on-now' : 'border-muted bg-surface'
            }`}
          >
            {piano.bass}
          </span>
        </p>
      )}
    </div>
  );
}
