import { Keys, type KeyMark } from '../../diagrams/Keys.tsx';
import { Neck, NUT } from '../../diagrams/Neck.tsx';
import { keysFor, stringOf, type Done } from './steps.ts';

interface Props {
  /** The steps of each stage. A stage that is not written yet has none. */
  stages: readonly (readonly string[])[];
  done: Done;
  /** The step that comes next, if any. */
  next?: string;
  /** How long each stage is, in pixels. */
  sizes: readonly number[];
  sideways: boolean;
  /** How wide the neck is, or how long the keys are. */
  breadth: number;
  leftHanded?: boolean;
}

/** Every step of the course as frets, with a line of bone at the end of each stage. */
export function CourseNeck({ stages, done, next, sizes, sideways, breadth, leftHanded = false }: Props) {
  if (sizes.length < stages.length) return null;
  const head = sideways ? 30 : 0;
  const start = (stage: number) => sizes.slice(0, stage).reduce((sum, size) => sum + size, 0);
  // A stage that is not written yet is plain wood.
  const steps = stages.flatMap((ids, stage) =>
    ids.map((id, i) => ({
      id,
      string: stringOf(i + 1),
      wire: start(stage) + (sizes[stage]! * (i + 1)) / ids.length,
      last: i === ids.length - 1,
    })),
  );
  const ends = steps.flatMap(({ last }, i) => (last ? [i + 1] : []));
  const narrowest = Math.min(...stages.map((ids, i) => (ids.length > 0 ? sizes[i]! / ids.length : Infinity)));
  const r = Math.min(narrowest * 0.42, 11);

  return (
    <Neck
      length={head + NUT + start(stages.length) + (sideways ? 0 : 96)}
      breadth={breadth}
      sideways={sideways}
      leftHanded={leftHanded}
      head={head}
      wires={steps.map(({ wire }) => wire)}
      wire={2}
      ends={ends}
      edges={!sideways}
      inlays={(fret) => (sideways && ends.includes(fret) && !done.has(steps[fret - 1]!.id) ? 2 : 0)}
      className="block w-full overflow-visible"
    >
      {(view) =>
        steps.map(({ id, string }, i) => {
          if (!done.has(id) && id !== next) return null;
          const middle = view.middle(i + 1);
          const along = view.at(string, i + 1);
          const place = sideways ? { cx: middle.x, cy: along.y } : { cx: along.x, cy: middle.y };
          return done.has(id) ? (
            <circle key={id} data-done={id} {...place} r={r} className="fill-pearl" />
          ) : (
            <circle key={id} data-next={id} {...place} r={r + 2} className="fill-wood stroke-pearl" strokeWidth="3" />
          );
        })
      }
    </Neck>
  );
}

/** Every step of the course as white keys. Each stage starts again at C. */
export function CourseKeys({ stages, done, next, sizes, sideways, breadth }: Props) {
  if (sizes.length < stages.length) return null;
  return (
    <div className={sideways ? 'flex' : undefined}>
      {stages.map((ids, stage) => {
        const size = sizes[stage]!;
        // Plain wood, like the end of a piano, for a stage that is not written yet.
        if (ids.length === 0) {
          return (
            <div
              key={stage}
              data-empty
              className={`bg-wood ${sideways ? 'border-l-2' : 'border-t-2'} border-bone`}
              style={sideways ? { width: size, height: breadth + 17 } : { height: size }}
            />
          );
        }
        const notes = keysFor(ids.length);
        return (
          <div key={stage} style={sideways ? { width: size } : { height: size }}>
            <Keys
              to={notes.at(-1)}
              upright={!sideways}
              sizes={ids.map(() => size / ids.length)}
              depth={breadth}
              names="none"
              marks={ids.flatMap((id, i): KeyMark[] => {
                if (done.has(id)) return [{ note: notes[i]!, done: true, small: 'note' }];
                return id === next ? [{ note: notes[i]!, small: 'ring' }] : [];
              })}
              className="block w-full"
            />
          </div>
        );
      })}
    </div>
  );
}
