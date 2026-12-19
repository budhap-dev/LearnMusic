import type { GuitarShape } from '../../content/schema.ts';
import { describeShape } from './describe.ts';
import { Neck, type NeckView } from './Neck.tsx';

interface Props {
  shape: GuitarShape;
  /** The shape the fingers are moving to. */
  next?: GuitarShape;
  /** How far the move to `next` has gone, from 0 to 1. */
  progress?: number;
  /** Strings sounding now, counted 6 (lowest) to 1. */
  activeStrings?: readonly number[];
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
  leftHanded = false,
  sideways = false,
  length = 290,
  breadth = 240,
  frets = 4,
  className,
}: Props) {
  // Shapes high on the neck start at their lowest pressed fret.
  const pressed = [shape, next].flatMap((s) => s?.frets.filter((f): f is number => f !== 'x' && f > 0) ?? []);
  const highest = Math.max(0, ...pressed);
  const firstFret = highest <= frets ? 1 : Math.min(...pressed);
  const marks = progress < 0.5 || !next ? shape : next;
  const head = breadth / 8;

  const drawFingers = ({ at, gap }: NeckView) => {
    const dotsOf = (s: GuitarShape) =>
      s.frets.flatMap((fret, index) => {
        const finger = s.fingers[index] ?? 0;
        if (fret === 'x' || finger === 0 || (s.barre && fret === s.barre.fret)) return [];
        return [{ finger, ...at(6 - index, fret) }];
      });
    const from = dotsOf(shape);
    const to = next ? dotsOf(next) : from;
    const r = gap * 0.46;
    const text = { fontSize: r * 1.25, className: 'fill-on-finger', dy: r * 0.44 };
    const { barre } = marks;
    const ends = barre && [at(barre.from, barre.fret), at(barre.to, barre.fret)];

    return (
      <>
        {marks.frets.map((fret, index) => {
          const { x, y } = at(6 - index, 0);
          const mark = gap * 0.17;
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
        {ends && (
          <g className="finger-1">
            <rect
              x={Math.min(ends[0]!.x, ends[1]!.x) - r}
              y={Math.min(ends[0]!.y, ends[1]!.y) - r}
              width={Math.abs(ends[0]!.x - ends[1]!.x) + 2 * r}
              height={Math.abs(ends[0]!.y - ends[1]!.y) + 2 * r}
              rx={r}
              fill="var(--finger)"
            />
            <text x={ends[0]!.x} y={ends[0]!.y} {...text}>
              1
            </text>
          </g>
        )}
        {[...new Set([...from, ...to].map((dot) => dot.finger))].sort().map((finger) => {
          const start = from.find((dot) => dot.finger === finger);
          const end = to.find((dot) => dot.finger === finger);
          const a = start ?? end!;
          const b = end ?? start!;
          const x = a.x + (b.x - a.x) * progress;
          const y = a.y + (b.y - a.y) * progress;
          const opacity = start && end ? 1 : start ? 1 - progress : progress;
          return (
            <g
              key={finger}
              data-finger={finger}
              className={`finger-${finger}`}
              style={{ transform: `translate(${x}px, ${y}px)`, opacity }}
            >
              <circle r={r} fill="var(--finger)" />
              <text {...text}>{finger}</text>
            </g>
          );
        })}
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
      faint={marks.frets.flatMap((fret, index) => (fret === 'x' ? [6 - index] : []))}
      description={describeShape(shape)}
      className={className}
    >
      {drawFingers}
    </Neck>
  );
}
