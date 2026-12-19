import type { GuitarShape } from '../../../content/schema.ts';
import { PickPattern } from '../../diagrams/PickPattern.tsx';
import { StrumPattern } from '../../diagrams/StrumPattern.tsx';
import { isPicking, pickedString, pickingSteps } from '../../music/picking.ts';
import { rhythm, type RhythmId } from './rhythm.ts';

interface Props {
  id: RhythmId;
  beatsPerBar: number;
  /** Where the music is in this bar, in beats. Null when stopped. */
  inBar: number | null;
  /** The shape being held, on guitar. */
  shape?: GuitarShape;
}

/** One bar of the rhythm, as strums or as plucked strings. */
export function BarPattern({ id, beatsPerBar, inBar, shape }: Props) {
  const at = (steps: readonly unknown[]) =>
    inBar === null ? null : Math.floor((inBar / beatsPerBar) * steps.length + 1e-6);

  if (shape && isPicking(id)) {
    const steps = pickingSteps(id, beatsPerBar).map((fingers) =>
      fingers.map((finger) => ({ finger, string: pickedString(finger, shape.frets) })),
    );
    return (
      <PickPattern
        steps={steps}
        beatsPerBar={beatsPerBar}
        active={at(steps)}
        className="mx-auto h-40 w-full max-w-sm short:h-28"
      />
    );
  }
  // A pianist has no up strums.
  const steps = rhythm(id, beatsPerBar).map((step) => (!shape && step === 'up' ? 'down' : step));
  return (
    <StrumPattern
      steps={steps}
      beatsPerBar={beatsPerBar}
      active={at(steps)}
      name={shape ? 'Strumming pattern' : 'Rhythm'}
      className="mx-auto h-24 w-full max-w-sm short:h-18"
    />
  );
}
