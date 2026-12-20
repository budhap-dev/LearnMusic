import { useId, type CSSProperties, type ReactNode } from 'react';
import type { Area, Moves } from '../../diagrams/Neck.tsx';
import type { Instrument, Palette } from '../../storage/preferences.ts';
import { drawings, type DrawingName } from '../drawings.ts';

// One short animation for each theme, on the neck or over the keys. Only `transform` and
// `opacity` move, with at most 16 pieces, and the pieces exist only while they move.

/** How long the longest of them takes, in milliseconds. */
export const MOVES = 2500;

/** Evenly spread, but with no pattern to see. From 0 to 1, and the same every time. */
const spread = (i: number, seed = 0) => ((i + 1) * 0.618 + seed) % 1;

/** Pale parts show on wood. On white keys they need a darker colour from the same theme. */
const paint: Record<Instrument, string> = { guitar: 'fill-spark', piano: 'fill-felt' };

type Vars = CSSProperties & Record<`--${string}`, string>;

interface Piece {
  x: number;
  y: number;
  animation: string;
  style: Vars;
}

/** One moving piece. Its place and its movement are on separate layers. */
const At = ({ x, y, animation, style, children }: Piece & { children: ReactNode }) => (
  <g transform={`translate(${x} ${y})`}>
    <g data-piece className={`decor ${animation}`} style={style}>
      {children}
    </g>
  </g>
);

/** One of the app's drawings around the place it is at. */
const Shape = ({ name, size }: { name: DrawingName; size: number }) => (
  <path d={drawings[name][0]!.d} fillRule="evenodd" transform={`scale(${size / 100}) translate(-50 -50)`} />
);

/** Nothing shows outside the neck. */
function Clip({ area: { width, height }, className, children }: { area: Area; className: string; children: ReactNode }) {
  const id = useId();
  return (
    <g className={`pointer-events-none ${className}`} clipPath={`url(#${id})`}>
      <clipPath id={id}>
        <rect width={width} height={height} />
      </clipPath>
      {children}
    </g>
  );
}

const pieces = (count: number) => Array.from({ length: count }, (_, i) => i);

/** Jazz club: notes drift up and sway. */
const smoke = ({ width, height }: Area) => {
  const rise = Math.min(height * 0.75, 170);
  return pieces(11).map((i) => (
    <At
      key={i}
      x={width * (0.06 + 0.88 * spread(i))}
      y={height * (0.35 + 0.65 * spread(i, 0.4) ** 0.8)}
      animation="animate-smoke"
      style={{ '--rise': `${-rise}px`, '--sway': `${i % 2 ? 9 : -9}px`, animationDelay: `${i * 60}ms` }}
    >
      <Shape name="quavers" size={22 + 16 * spread(i, 0.2)} />
    </At>
  ));
};

/** Concert hall: notes glide from the nut along the strings, as if the strings were a staff. */
const glide = ({ width, height, sideways, leftHanded }: Area) =>
  [4, 2, 5, 3, 1, 4, 6, 2, 3].map((line, i) => {
    const across = (sideways ? height : width) * (0.08 + (line - 1) * 0.168);
    const back = sideways && leftHanded;
    return (
      <At
        key={i}
        x={sideways ? (back ? width - 10 : 10) : across}
        y={sideways ? across : 10}
        animation="animate-glide"
        style={{
          '--x': sideways ? `${back ? -width : width}px` : '0px',
          '--y': sideways ? '0px' : `${height}px`,
          animationDelay: `${i * 110}ms`,
        }}
      >
        <Shape name="quavers" size={26} />
      </At>
    );
  });

/** Synthwave: level bars jump up from the edge. */
const level = ({ width, height, base }: Area) => {
  const along = base === 'bottom' ? width : height;
  const across = base === 'bottom' ? height : width;
  const turn = { bottom: undefined, left: `matrix(0 1 -1 0 ${across} 0)`, right: 'matrix(0 1 1 0 0 0)' }[base];
  const slot = along / 15;
  return (
    <g transform={turn}>
      {pieces(15).map((i) => {
        const tall = across * (0.4 + 0.55 * spread(i));
        return (
          <rect
            key={i}
            data-piece
            x={slot * (i + 0.15)}
            y={across - tall}
            width={slot * 0.7}
            height={tall}
            className="decor animate-level"
            style={{ animationDuration: `${1500 + 400 * spread(i, 0.3)}ms` }}
          />
        );
      })}
    </g>
  );
};

/** Campfire: fireflies rise and sway. */
const fireflies = ({ width, height }: Area) => {
  const rise = Math.min(height * 0.7, 130);
  return pieces(16).map((i) => (
    <At
      key={i}
      x={width * (0.05 + 0.9 * spread(i))}
      y={height * (0.3 + 0.7 * spread(i, 0.55))}
      animation="animate-firefly"
      style={{ '--rise': `${-rise}px`, '--sway': `${i % 2 ? 12 : -12}px`, animationDelay: `${i * 45}ms` }}
    >
      <circle r={3 + 3 * spread(i, 0.1)} />
    </At>
  ));
};

/** Record shop: one record rolls along the neck. */
const roll = ({ width, height, sideways, leftHanded }: Area) => {
  const across = sideways ? height : width;
  const size = across * 0.88;
  const back = sideways && leftHanded;
  const way = (sideways ? width : height) + size;
  return (
    <At
      x={sideways ? (back ? width + size / 2 : -size / 2) : across / 2}
      y={sideways ? across / 2 : -size / 2}
      animation="animate-roll"
      style={{
        '--x': sideways ? `${back ? -way : way}px` : '0px',
        '--y': sideways ? '0px' : `${way}px`,
        '--turn': back ? '-540deg' : '540deg',
      }}
    >
      <Shape name="record" size={size} />
    </At>
  );
};

/** What a theme does on the neck or the keys. Surf has no pieces: the strings or keys move. */
export function themeMoves(palette: Palette, instrument: Instrument): Moves {
  const draw = (shapes: (area: Area) => ReactNode) => (area: Area) => (
    <Clip area={area} className={paint[instrument]}>
      {shapes(area)}
    </Clip>
  );
  switch (palette) {
    case 'surf':
      return { sweep: { kind: 'wave', gap: 110 } };
    case 'jazz':
      return { over: draw(smoke) };
    case 'hall':
      return { over: draw(glide) };
    case 'synth':
      return { under: draw(level) };
    case 'folk':
      return { over: draw(fireflies) };
    case 'vinyl':
      return { over: draw(roll) };
  }
}
