export type Strum = 'down' | 'up' | null;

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
  const words = steps.map((strum, i) => `${count(i)} ${strum ?? 'wait'}`).join(', ');

  return (
    <svg
      role="img"
      aria-label={`${name}: ${words}`}
      viewBox={`0 0 ${steps.length * GAP} 92`}
      className={className}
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
            {strum && (
              <path
                d="M-5 10h10v26h9L0 56-14 36h9z"
                transform={strum === 'up' ? 'rotate(180 0 33)' : undefined}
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
