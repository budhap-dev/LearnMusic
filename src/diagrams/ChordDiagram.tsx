import type { GuitarShape } from '../../content/schema.ts';
import { describeShape } from './describe.ts';
import { Fingers } from './Fingers.tsx';
import { Neck, type NeckView } from './Neck.tsx';

interface Props {
  shape: GuitarShape;
  /** The shape the fingers are moving to. */
  next?: GuitarShape;
  /** How far the move to `next` has gone, from 0 to 1. */
  progress?: number;
  /** Strings sounding now, counted 6 (lowest) to 1. */
  activeStrings?: readonly number[];
  /** A number for each string that rings. A new number makes it ring again. */
  ringing?: Readonly<Partial<Record<number, number>>>;
  /** Called for each string a finger touches, muted or not. */
  onPluck?: (string: number) => void;
  leftHanded?: boolean;
  /** The neck lying down, with the nut on the left. */
  sideways?: boolean;
  /** The size of the picture along the strings and across them. */
  length?: number;
  breadth?: number;
  frets?: number;
  className?: string;
}

/** A chord on the neck, or the fingers on their way to the next one. */
export function ChordDiagram({
  shape,
  next,
  progress = 0,
  activeStrings = [],
  ringing,
  onPluck,
  leftHanded = false,
  sideways = false,
  length = 290,
  breadth = 240,
  frets = 4,
  className,
}: Props) {
  const marks = progress < 0.5 || !next ? shape : next;
  const pressedIn = (shapes: (GuitarShape | undefined)[]) =>
    shapes.flatMap((s) => s?.frets.filter((f): f is number => f !== 'x' && f > 0) ?? []);
  const both = pressedIn([shape, next]);
  // Two shapes too far apart for one picture are shown one after the other, with no slide.
  const apart = Math.max(0, ...both) > frets && Math.max(...both) - Math.min(...both) >= frets;
  // Shapes high on the neck start at their lowest pressed fret.
  const pressed = apart ? pressedIn([marks]) : both;
  const firstFret = Math.max(0, ...pressed) <= frets ? 1 : Math.min(...pressed);
  const head = Math.min(breadth / 8, 34);

  const draw = ({ at, gap, cell }: NeckView) => {
    const last = cell(1, firstFret + frets - 1);
    const r = Math.min(gap * 0.46, (sideways ? last.width : last.height) * 0.44, 26);
    return (
      <>
        {marks.frets.map((fret, index) => {
          const { x, y } = at(6 - index, 0);
          const mark = Math.min(gap * 0.17, 8);
          if (fret === 0) return <circle key={index} cx={x} cy={y} r={mark * 1.15} fill="none" className="stroke-bone" strokeWidth="3" />;
          if (fret !== 'x') return null;
          return (
            <path
              key={index}
              d={`M${x - mark} ${y - mark}l${mark * 2} ${mark * 2}m0 ${-mark * 2}l${-mark * 2} ${mark * 2}`}
              className="stroke-bone"
              strokeWidth="3.5"
            />
          );
        })}
        {firstFret > 1 && (
          <text {...(sideways ? { x: at(1, firstFret).x, y: 14 } : { x: 10, y: at(1, firstFret).y + 5 })} fontSize="15" className="fill-bone">
            {firstFret}
          </text>
        )}
        <Fingers {...(apart ? { shape: marks } : { shape, next, progress })} at={at} r={r} />
      </>
    );
  };

  return (
    <Neck
      length={length}
      breadth={breadth}
      sideways={sideways}
      leftHanded={leftHanded}
      head={head}
      frets={frets}
      firstFret={firstFret}
      lit={activeStrings}
      ringing={ringing}
      onPluck={onPluck}
      faint={marks.frets.flatMap((fret, index) => (fret === 'x' ? [6 - index] : []))}
      description={describeShape(shape)}
      className={className}
    >
      {draw}
    </Neck>
  );
}
