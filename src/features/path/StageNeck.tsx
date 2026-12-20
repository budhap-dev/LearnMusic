import type { GuitarShape } from '../../../content/schema.ts';
import { Fingers } from '../../diagrams/Fingers.tsx';
import { Keys } from '../../diagrams/Keys.tsx';
import { Neck, NUT, type Moves, type NeckView } from '../../diagrams/Neck.tsx';
import { keysFor, stringOf, type Done, type Step } from './steps.ts';

interface Props {
  steps: readonly Step[];
  done: Done;
  /** The step that is open, if any. */
  open?: string;
  /** The step that was just finished: its note lands, and its string rings. */
  landing?: string;
  /** How long each fret or key is, in pixels. */
  sizes: readonly number[];
  sideways: boolean;
  /** How wide the neck is, or how long the keys are. */
  breadth: number;
  leftHanded?: boolean;
  /** Plain wood after the last fret. */
  rest?: number;
  /** The note of the open step is about to land, so its fret is bare. */
  waiting?: boolean;
  /** The step that sounds now, from 0, while the stage plays its tune. */
  sounding?: number | null;
  moves?: Moves;
}

const TICK = 'M-7.5 .5l5 5.5 10-11.5';

/** The chord of the open lesson, on three small frets inside its fret. */
function ChordInFret({ shape, view, fret, sideways, leftHanded, breadth }: {
  shape: GuitarShape;
  view: NeckView;
  fret: number;
  sideways: boolean;
  leftHanded: boolean;
  breadth: number;
}) {
  const pressed = shape.frets.filter((f): f is number => f !== 'x' && f > 0);
  const first = Math.max(...pressed) <= 3 ? 1 : Math.min(...pressed);
  const place = (string: number, part: number) => {
    const { x, y, width, height } = view.cell(string, fret);
    return sideways
      ? { x: x + width * (leftHanded ? 1 - part : part), y: y + height / 2 }
      : { x: x + width / 2, y: y + height * part };
  };
  // Fingers side by side on one fret leave less room on a narrow neck.
  const crowded = shape.frets.some((f, i) => f !== 'x' && f > 0 && f === shape.frets[i + 1] && f !== shape.barre?.fret);
  const r = view.gap * (sideways || crowded || shape.barre ? 0.49 : 0.76);
  return (
    <>
      {[1, 2].map((line) => {
        const { x, y } = place(1, line / 3);
        return (
          <path key={line} d={sideways ? `M${x} 0V${breadth}` : `M0 ${y}H${breadth}`} className="stroke-fret" strokeWidth="1" opacity="0.7" />
        );
      })}
      {first > 1 && (
        <text {...(sideways ? { ...place(1, 1 / 6), dy: -view.gap * 0.6 } : { x: 10, y: place(1, 1 / 6).y + 5 })} fontSize="14" className="fill-bone">
          {first}
        </text>
      )}
      <Fingers shape={shape} at={(string, f) => place(string, (f - first + 0.5) / 3)} r={r} />
    </>
  );
}

/**
 * The steps of a stage as keys. Finished ones are in a shade. The tick, the number and the
 * name are beside each key.
 */
export function StageKeys({ steps, done, landing, sizes, sideways, breadth, sounding, moves }: Props) {
  const notes = keysFor(steps.length);
  return (
    <Keys
      to={notes.at(-1)}
      upright={!sideways}
      sizes={sizes}
      depth={breadth}
      names="all"
      marks={steps.flatMap(({ id }, i) =>
        done.has(id) ? [{ note: notes[i]!, done: true, lands: id === landing, active: i === sounding }] : [],
      )}
      moves={moves}
      className="block w-full"
    />
  );
}

/** The steps of a stage as frets: a pearl note for a finished one, and the next one open. */
export function StageNeck({ steps, done, open, landing, sizes, sideways, breadth, leftHanded = false, rest = 0, waiting = false, sounding = null, moves }: Props) {
  const wires = sizes.map((_, i) => sizes.slice(0, i + 1).reduce((sum, size) => sum + size, 0));
  const end = wires.at(-1) ?? 0;
  const head = sideways ? 30 : 0;
  const last = steps.length;
  const r = sideways ? breadth * 0.08 : 16;
  const landed = steps.find(({ id }) => id === landing);
  const sounds = sounding === null ? undefined : steps[sounding];
  // Two notes in a row can be on one string, so each step has its own number.
  const ringing = sounds ? { [stringOf(sounds.number)]: sounds.number + 1 } : landed && { [stringOf(landed.number)]: 1 };

  return (
    <Neck
      length={head + NUT + end + rest}
      breadth={breadth}
      sideways={sideways}
      leftHanded={leftHanded}
      head={head}
      wires={wires}
      edges={!sideways}
      ringing={ringing}
      lit={sounds && [stringOf(sounds.number)]}
      moves={moves}
      inlays={(fret) => {
        const step = steps[fret - 1];
        if (!step || done.has(step.id) || step.id === open) return 0;
        return fret === last ? 2 : [3, 5, 7, 9].includes(fret) ? 1 : 0;
      }}
      className="block w-full overflow-visible"
    >
      {(view) =>
        sizes.length < steps.length
          ? null
          : steps.map(({ id, number, shape }) => {
              const middle = view.middle(number);
              if (id === open && !waiting && shape) {
                return (
                  <g key={`open ${id}`} data-slide={`open ${id}`}>
                    <ChordInFret {...{ shape, view, sideways, leftHanded, breadth }} fret={number} />
                  </g>
                );
              }
              if (id === open && !waiting) {
                return (
                  <g key={`open ${id}`} data-slide={`open ${id}`}>
                    <g transform={`translate(${middle.x} ${middle.y})`}>
                      <circle r={r * 1.2} className="fill-pearl" />
                      <text y={r * 0.4} fontSize={r * 1.15} className="fill-on-finger">
                        {number}
                      </text>
                    </g>
                  </g>
                );
              }
              if (!done.has(id)) return null;
              const string = view.at(stringOf(number), number);
              const x = sideways ? middle.x : string.x;
              const y = sideways ? string.y : middle.y;
              return (
                <g key={id} data-done={id} data-sounding={id === sounds?.id || undefined} data-slide={`note ${id}`}>
                  <g transform={`translate(${x} ${y})`}>
                    <g className={id === landing ? 'decor animate-land' : undefined}>
                      <circle r={r} className={id === sounds?.id ? 'fill-now' : 'fill-pearl'} />
                      <path
                        d={TICK}
                        transform={`scale(${r / 16})`}
                        fill="none"
                        className="stroke-on-finger"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  </g>
                </g>
              );
            })
      }
    </Neck>
  );
}
