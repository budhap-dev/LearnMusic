interface Item {
  beat: number;
  length: number;
  label: string;
}

interface Props {
  items: readonly Item[];
  /** Total beats, after which the items come round again. */
  length: number;
  beatsPerBar: number;
  /** Where the music is now. Negative during the count-in. */
  beat: number;
  loop?: boolean;
  /** False before playing, when no block is highlighted. */
  started?: boolean;
  description: string;
  className?: string;
}

const BEAT = 46;
const NOW = 70;
const VIEW = 360;
const TOP = 18;
const HEIGHT = 56;

/** Blocks that slide towards a fixed marker. The block at the marker is the one to play. */
export function Timeline({
  items,
  length,
  beatsPerBar,
  beat,
  loop = false,
  started = true,
  description,
  className,
}: Props) {
  const inView = (start: number, size: number) => {
    const left = NOW + (start - beat) * BEAT;
    return left + size * BEAT > 0 && left < VIEW;
  };
  // When looping, the start appears again after the end, so the next block is always in sight.
  const rounds = loop ? [0, length] : [0];
  const bars = Array.from({ length: length / beatsPerBar + 1 }, (_, i) => i * beatsPerBar);

  return (
    <svg
      role="img"
      aria-label={description}
      viewBox={`0 0 ${VIEW} 96`}
      className={`ground ${className ?? ''}`}
      fontWeight="700"
      textAnchor="middle"
    >
      <rect y={TOP} width={VIEW} height={HEIGHT} className="fill-lane" />
      <g style={{ transform: `translateX(${NOW - beat * BEAT}px)` }}>
        {rounds.flatMap((offset) => [
          ...bars
            .filter((bar) => inView(bar + offset, 0.1))
            .map((bar) => (
              <line
                key={`bar ${bar + offset}`}
                x1={(bar + offset) * BEAT}
                x2={(bar + offset) * BEAT}
                y1={TOP - 8}
                y2={TOP + HEIGHT + 8}
                className="stroke-muted"
                strokeWidth="2"
              />
            )),
          ...items
            .filter((item) => inView(item.beat + offset, item.length))
            .map((item) => {
              const start = item.beat + offset;
              const active = started && beat + 1e-6 >= start && beat + 1e-6 < start + item.length;
              // The label stays by the marker while a long block passes under it.
              // Long names such as "D/F#" need more room from the edge.
              const edge = Math.min(item.length / 2, Math.max(0.5, (item.label.length * 6 + 10) / BEAT));
              const firstSpot = start + edge;
              const lastSpot = start + item.length - edge;
              const spot = Math.min(lastSpot, Math.max(firstSpot, beat + 0.5));
              return (
                <g key={`item ${start}`} data-active={active || undefined}>
                  <rect
                    x={start * BEAT + 2}
                    y={active ? TOP + 2 : TOP + 8}
                    width={item.length * BEAT - 4}
                    height={active ? HEIGHT - 4 : HEIGHT - 16}
                    rx="8"
                    className={active ? 'fill-now stroke-on-now' : 'fill-lane-block'}
                    strokeWidth={active ? 3 : 0}
                  />
                  <text
                    x={spot * BEAT}
                    y={TOP + HEIGHT / 2 + 7}
                    fontSize="20"
                    className={active ? 'fill-on-now' : 'fill-text'}
                  >
                    {item.label}
                  </text>
                </g>
              );
            }),
        ])}
      </g>
      <path d={`M${NOW - 9} 2h18l-9 13z`} className="fill-text" />
      <line x1={NOW} x2={NOW} y1="8" y2={TOP + HEIGHT + 10} className="stroke-text" strokeWidth="3" />
    </svg>
  );
}
