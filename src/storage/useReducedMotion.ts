import { useSyncExternalStore } from 'react';
import { getPreferences, usePreferences } from './preferences.ts';

const query = '(prefers-reduced-motion: reduce)';

function subscribe(listener: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}

/** The same, for code outside a component. */
export const isMotionReduced = () =>
  getPreferences().motion === 'reduced' || window.matchMedia(query).matches;

/** For movement drawn from the music. CSS handles the rest by itself. */
export function useReducedMotion(): boolean {
  const { motion } = usePreferences();
  const device = useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
  return motion === 'reduced' || device;
}
