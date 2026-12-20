import type { PickingFinger } from '../music/picking.ts';
import { useBox } from './useBox.ts';

/** The last three are down strums: a muted one, a loud one and a soft one. */
export type Strum = 'down' | 'up' | 'mute' | 'loud' | 'soft' | null;

export interface Pluck {
  finger: PickingFinger;
  string: number;
}

/** One bar of what the hand does. Two steps to a beat when there are more steps than beats. */
export type Pattern =
  | { kind: 'strum' | 'rhythm'; steps: readonly Strum[] }
  | { kind: 'pick'; steps: readonly (readonly Pluck[])[] };

interface Item {
  beat: number;
  length: number;
  label: string;
}

interface Props {
  /** What to play. Without it, the lane only counts the beats. */
  items?: readonly Item[];
  /** Total beats, after which the items come round again. */
  length: number;
  beatsPerBar: number;
  /** Where the music is now. Negative during the count-in, and null when stopped. */
  beat: number | null;
  /** Shown with the number of each beat. Without it, there are only numbers. */
  pattern?: Pattern;
  /** Describes the blocks. */
  description?: string;
}

const strumWords = { down: 'down', up: 'up', mute: 'muted', loud: 'loud', soft: 'soft' };
const pluckWords = { p: 'thumb', i: 'index', m: 'middle', a: 'ring' };
const names = { strum: 'Strumming pattern', rhythm: 'Rhythm', pick: 'Picking pattern' };

const countOf = (step: number, perBeat: number) => (step % perBeat === 0 ? String(step / perBeat + 1) : '&');

/** "Strumming pattern: 1 down, & wait, 2 down, & up". */
export function describePattern(pattern: Pattern, beatsPerBar: number): string {
  const perBeat = pattern.steps.length / beatsPerBar;
  const words =
    pattern.kind === 'pick'
      ? pattern.steps.map((plucks) => plucks.map(({ finger, string }) => `${pluckWords[finger]} on string ${string}`).join(' and '))
      : pattern.steps.map((strum) => (strum ? strumWords[strum] : 'wait'));
  return `${names[pattern.kind]}: ${words.map((word, i) => `${countOf(i, perBeat)} ${word}`).join(', ')}`;
}

const ARROW = 'M-3-10h6v9h6L0 10-9-1h6z';
const moves = { down: undefined, up: 'rotate(180)', loud: 'scale(1.4)', soft: 'scale(.65)' };

function Mark({ pattern, step, now }: { pattern: Pattern; step: number; now: boolean }) {
  if (pattern.kind === 'pick') {
    const letters = pattern.steps[step]!.map(({ finger }) => finger).join('');
    return (
      <>
        <rect x={-6 - letters.length * 5} y="-11" width={12 + letters.length * 10} height="22" rx="11" className={now ? 'fill-on-now' : 'fill-pearl'} />
        <text y="5" fontSize="16" className={now ? 'fill-now' : 'fill-lane'}>
          {letters}
        </text>
      </>
    );
  }
  const strum = pattern.steps[step];
  if (!strum) return null;
  if (strum === 'mute') {
    return <path d="M-7-7L7 7M7-7L-7 7" strokeWidth="5" strokeLinecap="round" className={now ? 'stroke-on-now' : 'stroke-pearl'} />;
  }
  return <path d={ARROW} transform={moves[strum]} className={now ? 'fill-on-now' : 'fill-pearl'} />;
}

/**
 * The music coming towards a fixed marker. Blocks show what to play, and under them each beat
 * shows its number and what the hand does. Only the beat being heard is marigold.
 */
export function Lane({ items = [], length, beatsPerBar, beat, pattern, description }: Props) {
  const [ref, { width }] = useBox<HTMLDivElement>({ width: 390, height: 116 });
  const perBeat = pattern ? pattern.steps.length / beatsPerBar : 1;
  const wide = width >= 900;
  const size = Math.max(wide ? 92 : 58, (pattern?.kind === 'pick' ? 48 : 40) * perBeat);
  const marker = wide ? 240 : 64;

  const at = beat ?? 0;
  const left = at - marker / size; // The first beat in view, and the last.
  const right = at + (width - marker) / size;
  const slide = { transform: `translateX(${marker - at * size}px)` };

  // The start appears again after the end, as often as it takes to fill the screen.
  const rounds = Array.from({ length: Math.ceil(right / length) + 1 }, (_, i) => i * length);
  const blocks = rounds.flatMap((offset) => items.map((item) => ({ ...item, start: item.beat + offset })));

  // The count-in has numbers too, but nothing to play.
  const countIn = beat !== null && beat < 0;
  const first = Math.max(countIn ? -beatsPerBar * perBeat : 0, Math.floor(left * perBeat));
  const steps = Array.from({ length: Math.max(0, Math.ceil(right * perBeat) - first) }, (_, i) => first + i);
  const inBar = (step: number) => {
    const count = beatsPerBar * perBeat;
    return ((step % count) + count) % count;
  };
  const current = beat === null ? null : Math.floor(beat * perBeat + 1e-6);
  const cell = size / perBeat;

  return (
    <div ref={ref} className="ground rounded-none">
      {items.length > 0 && (
        <svg role="img" aria-label={description} className="block h-15 w-full short:h-12" fontWeight="850">
          <g style={slide}>
            {blocks
              .filter(({ start, length: long }) => start + long > left && start < right)
              .map(({ start, length: long, label }) => {
                const active = beat !== null && beat + 1e-6 >= start && beat + 1e-6 < start + long;
                const room = long * size;
                // The name stays in view while a long block passes the edge.
                const text = label.length * 17;
                const x = Math.min(start * size + room - text - 12, Math.max(start * size + 11, left * size + 12));
                return (
                  <g key={start} data-active={active || undefined}>
                    <rect
                      x={start * size + 1.5}
                      y="20%"
                      width={room - 3}
                      height="72%"
                      rx="8"
                      className={active ? 'fill-pearl' : 'fill-lane-block'}
                    />
                    <text
                      x={room < 60 ? start * size + room / 2 : Math.max(start * size + 11, x)}
                      y="56%"
                      dominantBaseline="central"
                      textAnchor={room < 60 ? 'middle' : 'start'}
                      fontSize={room < 60 ? 18 : 21}
                      style={{ fontStretch: room < 60 ? '85%' : '125%' }}
                      className={`font-heading ${active ? 'fill-lane' : 'fill-pearl'}`}
                    >
                      {label}
                    </text>
                  </g>
                );
              })}
          </g>
          <path d={`M${marker - 9} 0h18l-9 11z`} className="fill-now" />
          <rect x={marker - 1.5} width="3" height="100%" className="fill-now" />
        </svg>
      )}
      <svg
        role="img"
        aria-label={pattern ? describePattern(pattern, beatsPerBar) : `${beatsPerBar} beats in a bar`}
        className="block h-14 w-full short:h-11"
        fontWeight="700"
        textAnchor="middle"
      >
        <g style={slide}>
          {steps.map((step) => {
            const now = step === current;
            const place = inBar(step);
            const marked = pattern && step >= 0 && pattern.steps[place];
            const middle = step * cell + cell / 2 - 1;
            const apart = cell < 50 ? 10 : 12;
            return (
              <g key={step} data-active={now || undefined}>
                {now && <rect x={step * cell + 1} y="4%" width={cell - 4} height="76%" rx="8" className="fill-now" />}
                <svg x={middle} y="42%" className="overflow-visible">
                  <text x={marked ? -apart : 0} y="6" fontSize={cell < 50 ? 16 : 18} className={now ? 'fill-on-now' : 'fill-pearl'}>
                    {countOf(place, perBeat)}
                  </text>
                  {marked && (
                    <g transform={`translate(${apart} 0)`}>
                      <Mark pattern={pattern} step={place} now={now} />
                    </g>
                  )}
                </svg>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
