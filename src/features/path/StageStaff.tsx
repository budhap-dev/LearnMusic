interface Props {
  total: number;
  done: number;
}

// The notes climb and fall like a tune. The shape is only decoration.
const heights = [0, 1, 2, 3, 2, 4, 3, 5, 4, 6];
const GAP = 10;

/** Progress as notes on a staff: one for each lesson, filled in when it is finished. */
export function StageStaff({ total, done }: Props) {
  const width = 300;
  const step = width / (total + 1);
  return (
    <svg
      role="img"
      aria-label={`${done} of ${total} lessons finished`}
      viewBox={`0 0 ${width} 72`}
      className="w-full text-on-accent"
      stroke="currentColor"
    >
      {[0, 1, 2, 3, 4].map((line) => (
        <line key={line} x1="0" x2={width} y1={18 + line * GAP} y2={18 + line * GAP} strokeWidth="1.5" opacity="0.6" />
      ))}
      {Array.from({ length: total }, (_, i) => {
        const x = step * (i + 1);
        const y = 58 - (heights[i % heights.length]! * GAP) / 2;
        const filled = i < done;
        return (
          <g key={i}>
            <line x1={x + 7.5} x2={x + 7.5} y1={y - 1} y2={y - 34} strokeWidth="2.5" />
            <ellipse
              cx={x}
              cy={y}
              rx="8"
              ry="6"
              transform={`rotate(-20 ${x} ${y})`}
              strokeWidth="2.5"
              className={filled ? 'fill-current' : 'fill-accent'}
            />
          </g>
        );
      })}
    </svg>
  );
}
