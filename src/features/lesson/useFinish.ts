import { useRef } from 'react';
import { useNavigate } from 'react-router';
import type { LearningPath } from '../../../content/schema.ts';
import { setPreferences } from '../../storage/preferences.ts';
import { completeSoon, useProgress } from '../../storage/progress.ts';
import { prepareTune } from '../../audio/tune.ts';
import { idsOf, isFinished, placeOf } from '../path/steps.ts';
import { tuneOf } from '../path/useStageTune.ts';
import type { Landing } from '../path/useLanding.ts';

/** Marks a lesson or a stage check as done, and goes back to its place on the neck. */
export function useFinish(path: LearningPath, id: string) {
  const navigate = useNavigate();
  const { done } = useProgress();
  const leaving = useRef(false);

  return async () => {
    if (leaving.current) return;
    leaving.current = true;
    const landing: Landing = { finished: id, again: done.has(id) };
    const after = { has: (other: string) => other === id || done.has(other) };
    const stage = path.stages.find((item) => idsOf(path.instrument, item).includes(id));
    if (stage && isFinished(path.instrument, stage, after)) {
      prepareTune(path.instrument, tuneOf(path.instrument, idsOf(path.instrument, stage).length));
    }
    // Saves first, so closing the app straight afterwards loses nothing.
    await completeSoon(id);
    // A link can open a piano lesson while the app shows the guitar.
    setPreferences({ instrument: path.instrument });
    const place = placeOf(path, id, after);
    // Replaces the lesson, so that the back button does not open it again.
    void navigate(place, { replace: true, state: landing });
  };
}
