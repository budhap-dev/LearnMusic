interface Props {
  /** Below 0 is too low and above 0 too high. Null when no string is heard. */
  cents: number | null;
  inTune: boolean;
  className?: string;
}

const MIDDLE = 180;
/** Half a fret each way. Anything further stays at the edge. */
const RANGE = 50;
const SCALE = 3;

/** A line with "in tune" in the middle. The marker shows how far away the string is. */
export function TunerMeter({ cents, inTune, className }: Props) {
  const shown = Math.max(-RANGE, Math.min(RANGE, cents ?? 0));
  return (
    <svg aria-hidden="true" viewBox="0 0 360 104" className={`ground ${className ?? ''}`} fontWeight="700" textAnchor="middle">
      <rect x={MIDDLE - RANGE * SCALE - 16} y="34" width={RANGE * SCALE * 2 + 32} height="28" rx="14" className="fill-lane" />
      {/* As wide as "in tune" is. */}
      <rect x={MIDDLE - 5 * SCALE - 11} y="26" width={10 * SCALE + 22} height="44" rx="12" className={inTune ? 'fill-ok' : 'fill-muted'} />
      <text x="34" y="94" fontSize="17" textAnchor="start" className="fill-text">
        ♭ too low
      </text>
      <text x="326" y="94" fontSize="17" textAnchor="end" className="fill-text">
        too high ♯
      </text>
      {cents !== null && (
        <g className="tuner-needle" style={{ transform: `translateX(${MIDDLE + shown * SCALE}px)` }}>
          <path d="M-11 2h22L0 22z" className="fill-text" />
          <rect x="-3" y="20" width="6" height="56" rx="3" className="fill-text stroke-lane" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}
