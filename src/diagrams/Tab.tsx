interface Props {
  notes: readonly { string: number; fret: number }[];
  className?: string;
}

const GAP = 22;
const TOP = 16;

/** Guitar tab: one line for each string, with string 1 at the top. */
export function Tab({ notes, className }: Props) {
  const width = Math.max(220, 60 + notes.length * 48);
  const words = notes
    .map(({ string, fret }) => `string ${string} ${fret === 0 ? 'open' : `fret ${fret}`}`)
    .join(', then ');
  return (
    <svg
      role="img"
      aria-label={`Tab: ${words}`}
      viewBox={`0 0 ${width} ${TOP * 2 + GAP * 5}`}
      className={`ground ${className ?? ''}`}
      fontWeight="700"
      textAnchor="middle"
    >
      {[1, 2, 3, 4, 5, 6].map((string) => {
        const y = TOP + (string - 1) * GAP;
        return (
          <g key={string}>
            <text x="10" y={y + 5} fontSize="14" className="fill-muted">
              {string}
            </text>
            <line x1="24" x2={width - 6} y1={y} y2={y} className="stroke-muted" strokeWidth="2" />
          </g>
        );
      })}
      {notes.map(({ string, fret }, index) => {
        const x = 56 + index * 48;
        const y = TOP + (string - 1) * GAP;
        return (
          <g key={index}>
            <circle cx={x} cy={y} r="13" className="fill-accent" />
            <text x={x} y={y + 6} fontSize="18" className="fill-on-accent">
              {fret}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
