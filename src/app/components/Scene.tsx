import { useId, type CSSProperties, type ReactNode } from 'react';
import { usePreferences, type Palette } from '../../storage/preferences.ts';

const after = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });
const petals = [0, 72, 144, 216, 288];

const fill = {
  1: 'fill-(--scene-1)',
  2: 'fill-(--scene-2)',
  3: 'fill-(--scene-3)',
  4: 'fill-(--scene-4)',
} as const;

/** A stage at sunset: two lights sweep across while the sun comes up. */
function Sunset() {
  const beam = useId();
  return (
    <>
      <linearGradient id={beam} x2="0" y2="1">
        <stop stopColor="currentColor" stopOpacity="0" />
        <stop offset="0.45" stopColor="currentColor" stopOpacity="0.3" />
        <stop offset="1" stopColor="currentColor" stopOpacity="0.1" />
      </linearGradient>
      {[
        [70, 0],
        [300, 300],
      ].map(([x, delay]) => (
        <g key={x} transform={`translate(${x} -6)`}>
          <path
            d="M-6 0h12l44 190h-100z"
            fill={`url(#${beam})`}
            className="decor animate-scene-sweep"
            style={{ ...after(delay!), transformOrigin: 'top' }}
          />
        </g>
      ))}
      <g className="decor animate-scene-up">
        <circle cx="232" cy="104" r="66" className={fill[4]} opacity="0.4" />
        <circle cx="232" cy="104" r="48" className={fill[1]} />
      </g>
      <path d="M-400 128C-250 96-90 92 10 112s130 26 190 4 110-26 170-8 240 20 400-14v80H-400z" className={fill[2]} />
      <path d="M-400 142c180-22 300-18 420-4s190 12 260-2 260-20 480 4v30H-400z" className={fill[3]} />
    </>
  );
}

const levels = [30, 52, 40, 74, 60, 92, 70, 48, 64, 36];

/** A striped sun over a grid, with bars that jump. */
function Neon() {
  const stripes = useId();
  return (
    <>
      <clipPath id={stripes}>
        <path d="M0 0h360v62H0zM0 66h360v9H0zM0 80h360v7H0zM0 93h360v5H0zM0 105h360v3H0z" />
      </clipPath>
      <g clipPath={`url(#${stripes})`}>
        <circle cx="232" cy="66" r="50" className={fill[1]} />
      </g>
      {[-380, -10, 300, 400].map((x) =>
        levels.slice(0, x === 300 ? 5 : 10).map((height, i) => (
          <rect
            key={`${x} ${i}`}
            x={x + i * 13}
            y={116 - height * 0.8}
            width="8"
            height={height * 0.8}
            className={`${i % 2 ? fill[2] : fill[3]} decor animate-scene-bars`}
            style={{ ...after(i * 90), transformOrigin: 'bottom' }}
          />
        )),
      )}
      <g className="stroke-(--scene-4)" strokeWidth="1.5" fill="none">
        <path d="M-400 124H760M-400 132H760M-400 144H760" />
        {[-14, -11, -8, -6, -4, -3, -2, -1, 0, 1, 2, 3, 4, 6, 8, 11, 14].map((i) => (
          <path key={i} d={`M${200 + i * 22} 116L${200 + i * 52} 162`} />
        ))}
      </g>
      <path d="M-400 116H760" className="stroke-(--scene-2)" strokeWidth="2.5" />
    </>
  );
}

/** A record that spins up, and the arm that drops on to it. */
const lounge = (
  <>
    {[
      [118, 4],
      [98, 3],
      [78, 2],
    ].map(([r, colour]) => (
      <circle key={r} cx="-6" cy="164" r={r} className={fill[colour as 2 | 3 | 4]} />
    ))}
    <circle cx="-6" cy="164" r="58" className={fill[1]} />
    <g transform="translate(-22 0)">
      <g className="decor animate-scene-spin">
        <circle cx="236" cy="90" r="80" className={fill[1]} />
        <g fill="none" className="stroke-(--scene-2)" strokeWidth="1.2">
          {[72, 64, 56, 48, 40].map((r) => (
            <circle key={r} cx="236" cy="90" r={r} />
          ))}
        </g>
        <path d="M236 90l-30-66a73 73 0 0 1 34-7zM236 90l30 66a73 73 0 0 1-34 7z" className={fill[3]} opacity="0.16" />
        <circle cx="236" cy="90" r="29" className={fill[3]} />
        <path d="M236 61a29 29 0 0 1 0 58z" className={fill[4]} />
        <circle cx="236" cy="90" r="4" className={fill[1]} />
      </g>
      <g className="decor animate-scene-arm" style={{ ...after(300), transformOrigin: '90% 5%' }}>
        <path d="M340 22l-8 74-40 26" fill="none" className="stroke-(--scene-3)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="340" cy="22" r="13" className={fill[3]} />
        <circle cx="340" cy="22" r="5" className={fill[1]} />
        <path d="M298 112l-16 10 6 10 17-10z" className={fill[2]} />
      </g>
    </g>
  </>
);

const pine = (x: number, y: number, size: number) => (
  <path
    key={x}
    transform={`translate(${x} ${y}) scale(${size})`}
    d="M0-60l14 22h-7l13 20h-8l14 22h-52l14-22h-8l13-20h-7z"
    className={fill[2]}
  />
);

const sparks = [
  [196, 70], [216, 44], [250, 54], [270, 26], [176, 34], [292, 66], [150, 62], [234, 18], [112, 38], [326, 40], [-60, 50],
  [-130, 30], [-210, 60], [420, 30], [480, 60], [560, 36],
] as const;

/** A fire between the trees, with sparks that rise. */
const campfire = (
  <>
    <path d="M-400 120c120-40 230-34 330-14s150-34 250-30 130 34 230 20 220-30 350 4v70H-400z" className={fill[1]} />
    {[
      [18, 134, 1.15], [56, 140, 0.8], [98, 136, 1], [318, 138, 1.2], [352, 134, 0.9], [-60, 136, 1.1], [-110, 140, 0.8],
      [-170, 134, 1.2], [-240, 138, 0.9], [410, 136, 1], [470, 138, 1.2], [530, 134, 0.8], [600, 138, 1.1],
    ].map(([x, y, size]) => pine(x!, y!, size!))}
    <path d="M-400 140c200-14 900-14 1160 0v30H-400z" className={fill[2]} />
    <circle cx="224" cy="120" r="44" className={fill[3]} opacity="0.22" />
    <path
      d="M225 72c3 14 22 22 22 45a22 22 0 0 1-45 1c0-11 7-14 9-25 6 4 8 9 8 14 7-8 9-20 6-35z"
      className={`${fill[3]} decor animate-scene-flame`}
      style={{ transformOrigin: 'bottom' }}
    />
    <path
      d="M224 138a10 10 0 0 1-10-10c0-8 8-10 10-19 4 9 10 11 10 19a10 10 0 0 1-10 10z"
      className={`${fill[4]} decor animate-scene-flame`}
      style={{ ...after(150), transformOrigin: 'bottom' }}
    />
    <path d="M196 146l56-9M196 137l56 9" className="stroke-(--scene-1)" strokeWidth="7" strokeLinecap="round" />
    {sparks.map(([x, y], i) => (
      <circle key={x} cx={x} cy={y} r={1.6 + (i % 3) * 0.7} className={`${fill[4]} decor animate-scene-float`} style={after((i % 8) * 170)} />
    ))}
  </>
);

const flower = (x: number, y: number, size: number, i: number) => (
  <g key={`${x} ${y}`} transform={`translate(${x} ${y}) scale(${size})`}>
    <g className="decor animate-pop" style={after(i * 110)}>
      {petals.map((turn) => (
        <path key={turn} d="M0 0c-9-6-9-15-4-19l4 4 4-4c5 4 5 13-4 19z" transform={`rotate(${turn})`} className={fill[2]} />
      ))}
      <circle r="3.5" className={fill[3]} />
    </g>
  </g>
);

const falling = [
  [40, 96], [78, 132], [118, 84], [150, 120], [196, 100], [214, 142], [260, 112], [300, 138], [20, 140], [-60, 100],
  [-130, 130], [420, 110], [480, 136],
] as const;

/** A branch in flower. Petals drift down and notes float up. */
const blossom = (
  <>
    <path
      d="M372 4C330 20 300 22 262 44s-52 22-92 24M316 22c-8 16-22 26-40 34M262 44c-14-12-30-18-50-16M372 4C460 30 560 10 700 40"
      fill="none"
      className="stroke-(--scene-1)"
      strokeWidth="6"
      strokeLinecap="round"
    />
    {[
      [172, 68, 1], [212, 28, 0.9], [226, 58, 1.2], [262, 42, 0.8], [276, 58, 1.1], [306, 26, 1.2], [344, 14, 0.9],
      [440, 24, 1.1], [520, 22, 0.9],
    ].map(([x, y, size], i) => flower(x!, y!, size!, i))}
    {falling.map(([x, y], i) => (
      <path
        key={x}
        d={`M${x} ${y}c-5-7-2-13 5-14 5 6 3 12-5 14z`}
        className={`${fill[i % 3 === 2 ? 3 : 2]} decor animate-scene-fall`}
        style={after((i % 7) * 190)}
      />
    ))}
    {[
      [60, 66], [110, 40], [330, 92],
    ].map(([x, y], i) => (
      <path
        key={x}
        d={`M${x} ${y}a4.5 3.5 0 1 1-1-2.500V${y! - 22}l12 5v5l-10-4z`}
        className={`${fill[4]} decor animate-scene-float`}
        style={after(400 + i * 300)}
      />
    ))}
  </>
);

const scenes: Record<Palette, ReactNode> = { sunset: <Sunset />, neon: <Neon />, lounge, campfire, blossom };

interface Props {
  className?: string;
  /** For showing a theme other than the one in use. */
  palette?: Palette;
}

/**
 * The picture of a theme. It moves once when it appears and then rests. Never shown on a
 * lesson or song screen, where the only movement is the music.
 */
export function Scene({ className = '', palette }: Props) {
  const current = usePreferences().palette;
  return (
    <svg
      key={palette ?? current}
      aria-hidden="true"
      viewBox="0 0 360 160"
      preserveAspectRatio="xMidYMax slice"
      className={`scene ${className}`}
    >
      {scenes[palette ?? current]}
    </svg>
  );
}
