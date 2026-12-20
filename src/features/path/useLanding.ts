import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';

/** What a finished lesson tells the Learn page, in the router's state. */
export interface Landing {
  finished: string;
  /** It was already done, so the count stays the same. */
  again: boolean;
}

/** Nothing yet, then the note lands, then the next fret opens. */
export type Moment = 'before' | 'land' | 'after';

/** Plays the return from a lesson once. A reload, or another visit, does not play it again. */
export function useLanding(ids: readonly string[]) {
  const state = useLocation().state as Partial<Landing> | null;
  const navigate = useNavigate();
  const still = useReducedMotion();
  const [landing] = useState(() =>
    state?.finished && ids.includes(state.finished) ? { finished: state.finished, again: state.again === true } : undefined,
  );
  const [moment, setMoment] = useState<Moment>(landing ? 'before' : 'after');

  useEffect(() => {
    if (!landing) return;
    void navigate('.', { replace: true, state: null, preventScrollReset: true });
    // The page slides in first. Without movement, the short wait lets a screen reader hear the count change.
    const timers = still
      ? [setTimeout(() => setMoment('after'), 50)]
      : [setTimeout(() => setMoment((now) => (now === 'before' ? 'land' : now)), 200), setTimeout(() => setMoment('after'), 650)];
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  }, []);

  return { landing, moment, skip: () => setMoment('after') };
}
