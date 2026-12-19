import type { Instrument } from '../storage/preferences.ts';

interface Props {
  hand: 'left' | 'right';
  /** Guitar counts 1 to 4 from the index finger. Piano counts 1 to 5 from the thumb. */
  instrument: Instrument;
  /** Fingers in use now. */
  active?: readonly number[];
  /** Shows p, i, m and a, the letters for the plucking hand on guitar. */
  letters?: boolean;
  className?: string;
}

// The back of a right hand, from the thumb outwards. A left hand is the mirror image.
const digits = [
  { x: 66, y: 160, length: 72, angle: -44 },
  { x: 76, y: 112, length: 78, angle: -9 },
  { x: 104, y: 106, length: 92, angle: 0 },
  { x: 132, y: 110, length: 82, angle: 7 },
  { x: 157, y: 124, length: 62, angle: 16 },
];
const WIDTH = 27;

export function Hand({ hand, instrument, active = [], letters = false, className }: Props) {
  const mirror = hand === 'left';
  const names = letters
    ? 'Thumb p, index finger i, middle finger m, ring finger a.'
    : `Fingers are numbered ${instrument === 'piano' ? '1 to 5 from the thumb' : '1 to 4 from the index finger'}.`;

  return (
    <svg
      role="img"
      aria-label={`Back of the ${hand} hand. ${names}`}
      viewBox="-20 0 230 232"
      className={`ground ${className ?? ''}`}
      fontWeight="700"
      textAnchor="middle"
    >
      <g transform={mirror ? 'translate(190 0) scale(-1 1)' : undefined}>
        <rect x="80" y="176" width="66" height="70" rx="10" className="fill-lane-block" />
        {digits.map(({ x, y, length, angle }, index) => {
          const number = instrument === 'piano' ? index + 1 : index;
          const label = letters ? 'pima'[index] : number || undefined;
          const isActive = active.includes(number);
          return (
            <g key={index} transform={`rotate(${angle} ${x} ${y})`}>
              <rect
                x={x - WIDTH / 2}
                y={y - length}
                width={WIDTH}
                height={length + 34}
                rx={WIDTH / 2}
                className="fill-lane-block stroke-lane"
                strokeWidth="2.5"
              />
              {label && (
                <g
                  transform={`translate(${x} ${y - length + 16}) rotate(${-angle}) scale(${mirror ? -1 : 1} 1)`}
                  className={`finger-${number}`}
                >
                  <circle
                    r={isActive ? 17 : 14}
                    className={isActive ? 'fill-now stroke-on-now' : letters ? 'fill-accent' : 'fill-(--finger)'}
                    strokeWidth="3"
                  />
                  <text y="6" fontSize="17" className={isActive ? 'fill-on-now' : 'fill-on-finger'}>
                    {label}
                  </text>
                </g>
              )}
            </g>
          );
        })}
        <rect x="62" y="106" width="108" height="98" rx="34" className="fill-lane-block" />
      </g>
    </svg>
  );
}
