import type { PickingFinger } from '../music/picking.ts';

export interface Pluck {
  finger: PickingFinger;
  string: number;
}

interface Props {
  /** One bar. The strings plucked at each step. */
  steps: readonly (readonly Pluck[])[];
  beatsPerBar: number;
  /** The step sounding now. */
  active?: number | null;
  className?: string;
}

const GAP = 40;
const LEFT = 26;
const ROW = 21;
const TOP = 16;
const words = { p: 'thumb', i: 'index', m: 'middle', a: 'ring' };

/** Which finger plucks which string. One line for each string, with string 1 at the top. */
export function PickPattern({ steps, beatsPerBar, active, className }: Props) {
  const perBeat = steps.length / beatsPerBar;
  const count = (step: number) => (step % perBeat === 0 ? String(step / perBeat + 1) : '&');
  const description = steps
    .map((plucks, i) => `${count(i)} ${plucks.map(({ finger, string }) => `${words[finger]} on string ${string}`).join(' and ')}`)
    .join(', ');
  const width = LEFT + steps.length * GAP + 4;
  const y = (string: number) => TOP + (string - 1) * ROW;

  return (
    <svg
      role="img"
      aria-label={`Picking pattern: ${description}`}
      viewBox={`0 0 ${width} 150`}
      className={`ground ${className ?? ''}`}
      fontWeight="700"
      textAnchor="middle"
    >
      {active != null && (
        <rect
          x={LEFT + active * GAP + 1}
          y="1"
          width={GAP - 2}
          height="147"
          rx="10"
          className="fill-now stroke-on-now"
          strokeWidth="2.5"
        />
      )}
      {[1, 2, 3, 4, 5, 6].map((string) => (
        <g key={string}>
          <text x="9" y={y(string) + 5} fontSize="13" className="fill-muted">
            {string}
          </text>
          <line x1={LEFT - 6} x2={width} y1={y(string)} y2={y(string)} className="stroke-muted" strokeWidth="1.5" />
        </g>
      ))}
      {steps.map((plucks, step) => {
        const now = step === active;
        return (
          <g key={step} transform={`translate(${LEFT + (step + 0.5) * GAP} 0)`} data-active={now || undefined}>
            {plucks.map(({ finger, string }) => (
              <g key={finger}>
                <circle cy={y(string)} r="12" className={now ? 'fill-on-now' : 'fill-accent'} />
                <text y={y(string) + 5} fontSize="16" className={now ? 'fill-now' : 'fill-on-accent'}>
                  {finger}
                </text>
              </g>
            ))}
            <text y="143" fontSize="15" className={now ? 'fill-on-now' : 'fill-text'}>
              {count(step)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
