import type { GuitarShape } from '../../content/schema.ts';
import { describeShape } from './describe.ts';

interface Props {
  shape: GuitarShape;
  /** The shape the fingers are moving to. */
  next?: GuitarShape;
  /** How far the move to `next` has gone, from 0 to 1. */
  progress?: number;
  /** Strings sounding now, counted 6 (lowest) to 1. */
  activeStrings?: readonly number[];
  leftHanded?: boolean;
  className?: string;
}

const LEFT = 30;
const TOP = 46;
const STRING_GAP = 28;
const FRET_GAP = 42;
const FRETS = 4;
const BOTTOM = TOP + FRETS * FRET_GAP;

interface Dot {
  finger: number;
  x: number;
  y: number;
}

export function ChordDiagram({
  shape,
  next,
  progress = 0,
  activeStrings = [],
  leftHanded = false,
  className,
}: Props) {
  const stringX = (string: number) =>
    LEFT + (leftHanded ? string - 1 : 6 - string) * STRING_GAP;

  // Shapes high on the neck start at their lowest pressed fret.
  const pressed = [shape, next].flatMap((s) => s?.frets.filter((f) => f !== 'x' && f > 0) ?? []);
  const highest = Math.max(0, ...(pressed as number[]));
  const firstFret = highest <= FRETS ? 1 : Math.min(...(pressed as number[]));
  const fretY = (fret: number) => TOP + (fret - firstFret + 0.5) * FRET_GAP;

  const dotsOf = (s: GuitarShape): Dot[] =>
    s.frets.flatMap((fret, index) => {
      const finger = s.fingers[index] ?? 0;
      if (fret === 'x' || finger === 0 || (s.barre && fret === s.barre.fret)) return [];
      return [{ finger, x: stringX(6 - index), y: fretY(fret) }];
    });

  const from = dotsOf(shape);
  const to = next ? dotsOf(next) : from;
  const fingers = [...new Set([...from, ...to].map((dot) => dot.finger))].sort();
  const marks = progress < 0.5 || !next ? shape : next;

  return (
    <svg
      role="img"
      aria-label={describeShape(shape)}
      viewBox="0 0 200 232"
      className={`ground ${className ?? ''}`}
      fontWeight="700"
      textAnchor="middle"
    >
      {Array.from({ length: FRETS + 1 }, (_, line) => (
        <line
          key={line}
          x1={LEFT}
          x2={LEFT + 5 * STRING_GAP}
          y1={TOP + line * FRET_GAP}
          y2={TOP + line * FRET_GAP}
          className="stroke-muted"
          strokeWidth="2"
        />
      ))}
      {firstFret === 1 ? (
        <rect x={LEFT - 3} y={TOP - 7} width={5 * STRING_GAP + 6} height="8" rx="2" className="fill-text" />
      ) : (
        <text x="12" y={fretY(firstFret) + 5} fontSize="15" className="fill-text">
          {firstFret}
        </text>
      )}

      {[6, 5, 4, 3, 2, 1].map((string) => {
        const x = stringX(string);
        const fret = marks.frets[6 - string];
        const active = activeStrings.includes(string);
        return (
          <g key={string}>
            {active && <line x1={x} x2={x} y1={TOP} y2={BOTTOM} className="stroke-on-now" strokeWidth="9" />}
            <line
              x1={x}
              x2={x}
              y1={TOP}
              y2={BOTTOM}
              className={active ? 'stroke-now' : 'stroke-text'}
              strokeWidth={active ? 5 : 1 + string * 0.4}
            />
            {fret === 'x' && (
              <path
                d={`M${x - 6} 18l12 12m0 -12l-12 12`}
                className="stroke-muted"
                strokeWidth="3"
                strokeLinecap="round"
              />
            )}
            {fret === 0 && (
              <circle cx={x} cy="24" r="7" fill="none" className="stroke-text" strokeWidth="2.5" />
            )}
          </g>
        );
      })}

      {marks.barre && (
        <g className="finger-1">
          <rect
            x={Math.min(stringX(marks.barre.from), stringX(marks.barre.to)) - 13}
            y={fretY(marks.barre.fret) - 13}
            width={Math.abs(marks.barre.from - marks.barre.to) * STRING_GAP + 26}
            height="26"
            rx="13"
            fill="var(--finger)"
          />
          <text x={stringX(marks.barre.from)} y={fretY(marks.barre.fret) + 6} fontSize="17" className="fill-on-finger">
            1
          </text>
        </g>
      )}

      {fingers.map((finger) => {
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
            <circle r="13.5" fill="var(--finger)" />
            <text y="6" fontSize="17" className="fill-on-finger">
              {finger}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
