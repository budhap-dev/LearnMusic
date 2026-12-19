/** The last three are down strums: a muted one, a loud one and a soft one. */
export type Strum = 'down' | 'up' | 'mute' | 'loud' | 'soft' | null;

const inWords = { down: 'down', up: 'up', mute: 'muted', loud: 'loud', soft: 'soft' };
const moves = { down: '', up: 'rotate(180 0 33)', loud: '', soft: 'translate(0 13) scale(0.6)' };

interface Props {
  /** One bar. Two steps to a beat when there are more steps than beats. */
  steps: readonly Strum[];
  beatsPerBar: number;
  /** The step sounding now. */
  active?: number | null;
  /** What to call it. Pianists do not strum. */
  name?: string;
  className?: string;
}

const GAP = 44;

export function StrumPattern({ steps, beatsPerBar, active, name = 'Strumming pattern', className }: Props) {
  const perBeat = steps.length / beatsPerBar;
  const count = (step: number) => (step % perBeat === 0 ? String(step / perBeat + 1) : '&');
  const words = steps.map((strum, i) => `${count(i)} ${strum ? inWords[strum] : 'wait'}`).join(', ');

  return (
    <svg
      role="img"
      aria-label={`${name}: ${words}`}
      viewBox={`0 0 ${steps.length * GAP} 92`}
      className={`ground ${className ?? ''}`}
      fontWeight="700"
      textAnchor="middle"
    >
      {steps.map((strum, step) => {
        const now = step === active;
        return (
          <g key={step} transform={`translate(${(step + 0.5) * GAP} 0)`} data-active={now || undefined}>
            {now && (
              <rect x="-20" y="2" width="40" height="88" rx="10" className="fill-now stroke-on-now" strokeWidth="3" />
            )}
            {strum === 'mute' && (
              <path
                d="M-11 22l22 22m0-22l-22 22"
                strokeWidth="7"
                strokeLinecap="round"
                className={now ? 'stroke-on-now' : 'stroke-accent'}
              />
            )}
            {strum && strum !== 'mute' && (
              <path
                d={strum === 'loud' ? 'M-9 5h18v25h10L0 60-19 30h10z' : 'M-5 10h10v26h9L0 56-14 36h9z'}
                transform={moves[strum] || undefined}
                className={now ? 'fill-on-now' : 'fill-accent'}
              />
            )}
            <text y="82" fontSize="19" className={now ? 'fill-on-now' : 'fill-text'}>
              {count(step)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
