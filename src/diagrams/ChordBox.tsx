import type { GuitarShape } from '../../content/schema.ts';

interface Props {
  shape: GuitarShape;
  leftHanded?: boolean;
  className?: string;
}

const GAP = 12;
const FRET = 15;

/** A small chord picture in one colour, for the chord that comes next. The name is beside it. */
export function ChordBox({ shape, leftHanded = false, className }: Props) {
  const { frets, barre } = shape;
  const pressed = frets.filter((fret): fret is number => fret !== 'x' && fret > 0);
  const first = Math.max(0, ...pressed) <= 4 ? 1 : Math.min(...pressed);
  const x = (string: number) => 18 + (leftHanded ? string - 1 : 6 - string) * GAP;
  const y = (fret: number) => 4 + (fret - first + 0.5) * FRET;
  return (
    <svg aria-hidden="true" viewBox="0 0 90 68" className={className} fill="currentColor" stroke="none">
      {first === 1 ? (
        <rect x="17" y="1" width={5 * GAP + 2} height="4" />
      ) : (
        <text x="7" y={y(first) + 5} fontSize="13" fontWeight="700" textAnchor="middle">
          {first}
        </text>
      )}
      {[0, 1, 2, 3, 4].map((line) => (
        <rect key={line} x="17.5" y={3.5 + line * FRET} width={5 * GAP + 1} height="1" />
      ))}
      {[1, 2, 3, 4, 5, 6].map((string) => (
        <rect key={string} x={x(string) - 0.5} y="4" width="1" height={4 * FRET} />
      ))}
      {barre && (
        <rect
          x={Math.min(x(barre.from), x(barre.to)) - 5}
          y={y(barre.fret) - 5}
          width={Math.abs(x(barre.from) - x(barre.to)) + 10}
          height="10"
          rx="5"
        />
      )}
      {frets.map((fret, i) =>
        fret === 'x' || fret === 0 || fret === barre?.fret ? null : <circle key={i} cx={x(6 - i)} cy={y(fret)} r="5.5" />,
      )}
    </svg>
  );
}
