import { useRef } from 'react';
import { useNavigate } from 'react-router';
import type { LearningPath } from '../../../content/schema.ts';
import { setPreferences } from '../../storage/preferences.ts';
import { completeSoon, useProgress } from '../../storage/progress.ts';
import { placeOf } from '../path/steps.ts';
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
    // Saves first, so closing the app straight afterwards loses nothing.
    await completeSoon(id);
    // A link can open a piano lesson while the app shows the guitar.
    setPreferences({ instrument: path.instrument });
    const place = placeOf(path, id, { has: (other) => other === id || done.has(other) });
    // Replaces the lesson, so that the back button does not open it again.
    void navigate(place, { replace: true, state: landing });
  };
}
