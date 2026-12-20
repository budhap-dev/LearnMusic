import { createContext, useContext, useRef, type PointerEvent, type ReactNode } from 'react';
import { nearestString, stringsPassed } from './pluck.ts';
import { fretWires } from './spacing.ts';

/** The shape of the marks on the neck, in a box of 24 by 24. The theme sets it. */
export const InlayShape = createContext('M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0z');

export interface NeckView {
  /** Where a finger goes: just behind the fret wire. Fret 0 is the space before the nut. */
  at: (string: number, fret: number) => { x: number; y: number };
  /** The middle of a fret, between the two middle strings. */
  middle: (fret: number) => { x: number; y: number };
  /** The distance from one string to the next. */
  gap: number;
  /** A rectangle over one string and one fret, for touching. */
  cell: (string: number, fret: number) => { x: number; y: number; width: number; height: number };
}

/** The space that decoration can move in: the whole neck, or all the keys. */
export interface Area {
  width: number;
  height: number;
  sideways: boolean;
  leftHanded: boolean;
  /** The edge that things stand on when they grow across it: the side of string 6, or the front of the keys. */
  base: 'bottom' | 'left' | 'right';
}

/** Strings or keys that move one after another, as decoration. */
export interface Sweep {
  /** `ring` is a strum, and `wave` is a slower and wider swing. */
  kind: 'ring' | 'wave';
  /** From one to the next, in milliseconds. */
  gap: number;
}

/** Short decoration on a neck or on keys. See `app/components/themeMoves.tsx`. */
export interface Moves {
  sweep?: Sweep;
  /** Drawn behind the strings. Keys have none, so there it goes over them. */
  under?: (area: Area) => ReactNode;
  /** Drawn over the strings or the keys, and behind fingers and notes. */
  over?: (area: Area) => ReactNode;
}

interface Props {
  /** The size of the picture along the strings and across them. */
  length: number;
  breadth: number;
  /** The nut on the left and string 1 at the top. Otherwise the nut is at the top. */
  sideways?: boolean;
  leftHanded?: boolean;
  /** Space before the nut, for marks and open strings. */
  head?: number;
  frets?: number;
  /** The first fret shown. Above 1 there is no nut. */
  firstFret?: number;
  /** How far each fret wire is from the nut. Without it, the wires are spaced as on a guitar. */
  wires?: readonly number[];
  /** How thick each fret wire is. */
  wire?: number;
  /** Frets that end a part of the neck. Their wire is a line of bone. */
  ends?: readonly number[];
  /** Marks on a fret: none, one, or two as on fret 12. */
  inlays?: (fret: number) => number;
  /** Bone edges along the neck, where it does not reach the edge of the screen. */
  edges?: boolean;
  /** Strings to play now. */
  lit?: readonly number[];
  /** Strings that must not sound. */
  faint?: readonly number[];
  /** A number for each string that rings. A new number makes it ring again. */
  ringing?: Readonly<Partial<Record<number, number>>>;
  /** Decoration for a moment. Leave it out while music plays. */
  moves?: Moves;
  /**
   * Called for each string that a finger touches or is dragged across, with the fret it is at.
   * Give people who cannot point a button that does the same.
   */
  onPluck?: (string: number, fret: number) => void;
  /** Describes the picture. Without it, the picture is hidden from screen readers. */
  description?: string;
  /** Set when the neck holds buttons. */
  interactive?: boolean;
  className?: string;
  children?: (view: NeckView) => ReactNode;
}

const strings = [1, 2, 3, 4, 5, 6];
/** How thick the nut is. */
export const NUT = 10;
const usualInlays = (fret: number) => (fret % 12 === 0 ? 2 : [3, 5, 7, 9].includes(fret % 12) ? 1 : 0);

/** A piece of guitar neck. What lies on it is drawn by `children`. */
export function Neck({
  length,
  breadth,
  sideways = false,
  leftHanded = false,
  head = 0,
  frets = 4,
  firstFret = 1,
  wires = fretWires(frets, length - head - NUT),
  wire: thickness = 4,
  ends = [],
  inlays = usualInlays,
  edges = false,
  lit = [],
  faint = [],
  ringing = {},
  moves,
  onPluck,
  description,
  interactive = false,
  className,
  children,
}: Props) {
  const inlay = useContext(InlayShape);
  /** Where the finger is, and the string it landed on, which must not sound twice. */
  const finger = useRef<{ across: number; landed?: number }>(null);
  const gap = (breadth * 0.84) / 5;
  const start = head + NUT;

  // Along the strings, and across them, to a place on the screen.
  const place = (along: number, across: number) =>
    sideways ? { x: leftHanded ? length - along : along, y: across } : { x: across, y: along };
  const box = (along: number, across: number, size: number, wide: number) => {
    const { x, y } = place(along, across);
    return sideways
      ? { x: leftHanded ? x - size : x, y, width: size, height: wide }
      : { x, y, width: wide, height: size };
  };
  const lowFirst = sideways ? false : !leftHanded;
  const across = (string: number) => breadth * 0.08 + (lowFirst ? 6 - string : string - 1) * gap;
  const wire = (index: number) => start + (index < 0 ? 0 : (wires[index] ?? length - start));

  const view: NeckView = {
    gap,
    at: (string, fret) => {
      const index = fret - firstFret;
      if (fret === 0) return place(head / 2, across(string));
      const size = wire(index) - wire(index - 1);
      return place(wire(index) - Math.max(size * 0.4, Math.min(size / 2, gap * 0.62)), across(string));
    },
    middle: (fret) => place((wire(fret - firstFret) + wire(fret - firstFret - 1)) / 2, breadth / 2),
    cell: (string, fret) => {
      const index = fret - firstFret;
      const from = fret === 0 ? 0 : wire(index - 1);
      return box(from, across(string) - gap / 2, (fret === 0 ? head : wire(index)) - from, gap);
    },
  };

  const pluckAt = (event: PointerEvent<SVGRectElement>, down: boolean) => {
    if (!onPluck || (!down && !finger.current)) return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - left) / width;
    const y = (event.clientY - top) / height;
    const to = (sideways ? y : x) * breadth;
    const along = (sideways ? (leftHanded ? 1 - x : x) : y) * length;
    const past = wires.findIndex((_, index) => along < wire(index));
    const fret = along < head ? 0 : firstFret + (past < 0 ? wires.length - 1 : past);
    const places = strings.map((string) => ({ string, across: across(string) }));
    if (down) {
      const landed = nearestString(places, to);
      finger.current = { across: to, landed };
      onPluck(landed, fret);
      return;
    }
    const { across: from, landed } = finger.current!;
    const passed = stringsPassed(places, from, to).filter((string) => string !== landed);
    finger.current = { across: to, landed: passed.length > 0 ? undefined : landed };
    passed.forEach((string) => onPluck(string, fret));
  };

  const area: Area = {
    width: sideways ? length : breadth,
    height: sideways ? breadth : length,
    sideways,
    leftHanded,
    base: sideways ? 'bottom' : leftHanded ? 'right' : 'left',
  };
  const sweep = moves?.sweep;
  const swing = sweep?.kind === 'wave' ? 'wave' : 'ring';
  const strumming = {
    ring: sideways ? 'animate-ring-down' : 'animate-ring-across',
    wave: sideways ? 'animate-wave-down' : 'animate-wave-across',
  }[swing];

  const line = (along: number, size: number) => box(along - size / 2, 0, size, breadth);
  const narrowest = Math.min(...wires.map((at, i) => at - (wires[i - 1] ?? 0)));
  const size = Math.min(Math.min(gap, narrowest) * 0.5, 22);

  return (
    <svg
      role={description ? (interactive ? 'group' : 'img') : undefined}
      aria-label={description}
      aria-hidden={description ? undefined : true}
      viewBox={sideways ? `0 0 ${length} ${breadth}` : `0 0 ${breadth} ${length}`}
      // The page still scrolls along the strings. Across them, the finger plays. Chrome takes
      // `touch-action` from the picture itself, and not from a shape inside it.
      className={`neck ${onPluck ? `select-none touch-pinch-zoom ${sideways ? 'touch-pan-x' : 'touch-pan-y'}` : ''} ${className ?? ''}`}
      fontWeight="700"
      textAnchor="middle"
    >
      <rect width={sideways ? length : breadth} height={sideways ? breadth : length} className="fill-wood" />

      {wires.map((_, i) => {
        const fret = firstFret + i;
        const count = inlays(fret);
        const { x, y } = view.middle(fret);
        const apart = count === 2 ? gap : 0;
        return Array.from({ length: count }, (_, side) => {
          const move = side === 0 ? -apart : apart;
          return (
            <g key={`${fret} ${side}`} data-slide={`inlay ${fret} ${side}`}>
              <path
                d={inlay}
                fillRule="evenodd"
                className="fill-inlay"
                transform={`translate(${x - size / 2 + (sideways ? 0 : move)} ${y - size / 2 + (sideways ? move : 0)}) scale(${size / 24})`}
              />
            </g>
          );
        });
      })}

      {wires.map((at, i) => (
        <g key={i} data-slide={`wire ${i}`}>
          {ends.includes(firstFret + i) ? (
            <rect {...line(start + at, thickness * 2)} className="fill-bone" />
          ) : (
            <>
              <rect {...line(start + at, thickness)} className="fill-fret" />
              <rect {...line(start + at - thickness / 4, thickness / 4)} className="fill-bone" />
            </>
          )}
        </g>
      ))}

      {moves?.under?.(area)}

      {strings.map((string) => {
        const now = lit.includes(string);
        const wide = 1 + string * 0.45 + (now ? 2 : 0);
        const ring = ringing[string];
        return (
          <rect
            key={`${string} ${ring ?? ''} ${sweep?.kind ?? ''}`}
            data-string={string}
            data-lit={now || undefined}
            {...box(head, across(string) - wide / 2, length - head, wide)}
            opacity={faint.includes(string) ? 0.4 : undefined}
            className={`${now ? 'fill-now' : 'fill-string'} ${ring === undefined && !sweep ? '' : `decor ${strumming}`}`}
            style={sweep && { animationDelay: `${(6 - string) * sweep.gap}ms` }}
          />
        );
      })}

      {firstFret === 1 && <rect {...box(head, 0, NUT, breadth)} className="fill-bone" />}
      {edges && (
        <>
          <rect {...box(head, 0, length - head, 3)} className="fill-bone" />
          <rect {...box(head, breadth - 3, length - head, 3)} className="fill-bone" />
        </>
      )}
      {moves?.over?.(area)}
      {children?.(view)}
      {onPluck && (
        <rect
          data-pluck
          width={sideways ? length : breadth}
          height={sideways ? breadth : length}
          fill="transparent"
          className="cursor-pointer"
          onPointerDown={(event) => {
            if (event.button === 0) pluckAt(event, true);
          }}
          onPointerMove={(event) => pluckAt(event, false)}
          onPointerUp={() => (finger.current = null)}
          onPointerCancel={() => (finger.current = null)}
          onPointerLeave={() => (finger.current = null)}
        />
      )}
    </svg>
  );
}
