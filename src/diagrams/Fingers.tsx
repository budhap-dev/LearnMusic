import type { GuitarShape } from '../../content/schema.ts';

interface Props {
  shape: GuitarShape;
  /** The shape the fingers are moving to. */
  next?: GuitarShape;
  /** How far the move to `next` has gone, from 0 to 1. */
  progress?: number;
  /** Where a finger goes on the picture. */
  at: (string: number, fret: number) => { x: number; y: number };
  /** The size of a finger, from its middle to its edge. */
  r: number;
}

/** The fingers of a chord, on a neck. Barres are one long finger. */
export function Fingers({ shape, next, progress = 0, at, r }: Props) {
  const dotsOf = (s: GuitarShape) =>
    s.frets.flatMap((fret, index) => {
      const finger = s.fingers[index] ?? 0;
      if (fret === 'x' || finger === 0 || (s.barre && fret === s.barre.fret)) return [];
      return [{ finger, ...at(6 - index, fret) }];
    });
  const from = dotsOf(shape);
  const to = next ? dotsOf(next) : from;
  const text = { fontSize: r * 1.25, className: 'fill-on-finger', dy: r * 0.44 };
  const { barre } = progress < 0.5 || !next ? shape : next;
  const ends = barre && [at(barre.from, barre.fret), at(barre.to, barre.fret)];

  return (
    <>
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
}
