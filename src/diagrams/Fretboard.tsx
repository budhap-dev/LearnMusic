import { noteAt } from '../music/guitar.ts';
import { Neck } from './Neck.tsx';
import { pressProps } from './press.ts';

export interface FretboardNote {
  string: number;
  fret: number;
  finger?: number;
  /** Sounding now. */
  active?: boolean;
  /** Text to show instead of the finger number. */
  label?: string;
}

interface Props {
  notes?: readonly FretboardNote[];
  frets?: number;
  /** The size of the picture along the strings and across them. */
  length?: number;
  breadth?: number;
  leftHanded?: boolean;
  /** Describes the picture for people who cannot see it. */
  description: string;
  /** Makes every place on the neck a button. */
  onPress?: (string: number, fret: number) => void;
  /** A number for each string that rings. A new number makes it ring again. */
  ringing?: Readonly<Partial<Record<number, number>>>;
  /** Called for each string a finger touches, with the fret it is at. */
  onPluck?: (string: number, fret: number) => void;
  className?: string;
}

/** The neck as a player sees tab: string 1 at the top, the nut on the left. */
export function Fretboard({
  notes = [],
  frets = 4,
  length = 400,
  breadth = 216,
  leftHanded = false,
  description,
  onPress,
  ringing,
  onPluck,
  className,
}: Props) {
  return (
    <Neck
      length={length}
      breadth={breadth}
      head={52}
      sideways
      leftHanded={leftHanded}
      frets={frets}
      lit={notes.flatMap(({ string, active }) => (active ? [string] : []))}
      ringing={ringing}
      onPluck={onPluck}
      description={description}
      interactive={Boolean(onPress)}
      className={className}
    >
      {({ at, cell, gap }) => (
        <>
          {[1, 2, 3, 4, 5, 6].map((string) => (
            <text key={string} x={leftHanded ? length - 9 : 9} y={at(string, 0).y + 5} fontSize="13" className="fill-bone">
              {string}
            </text>
          ))}
          {onPress &&
            [1, 2, 3, 4, 5, 6].flatMap((string) =>
              Array.from({ length: frets + 1 }, (_, fret) => (
                <rect
                  key={`${string}-${fret}`}
                  {...pressProps(() => onPress(string, fret))}
                  aria-label={fret === 0 ? `String ${string}, open` : `String ${string}, fret ${fret}`}
                  {...cell(string, fret)}
                  rx="6"
                  className="press-area"
                />
              )),
            )}
          {notes.map(({ string, fret, finger, active, label }) => {
            const { x, y } = at(string, fret);
            const r = Math.min(gap, 38) * (active ? 0.48 : 0.42);
            return (
              <g
                key={`${string}-${fret}`}
                className={`pointer-events-none ${finger ? `finger-${finger}` : ''}`}
                style={{ transform: `translate(${x + (fret === 0 ? (leftHanded ? -8 : 8) : 0)}px, ${y}px)` }}
                data-note={noteAt(string, fret)}
                data-active={active || undefined}
              >
                <circle r={r} className={active ? 'fill-now' : finger ? 'fill-(--finger)' : 'fill-pearl'} />
                <text y="6" fontSize="16" className={active ? 'fill-on-now' : 'fill-on-finger'}>
                  {label ?? (finger || noteAt(string, fret).replace(/\d/, ''))}
                </text>
              </g>
            );
          })}
        </>
      )}
    </Neck>
  );
}
