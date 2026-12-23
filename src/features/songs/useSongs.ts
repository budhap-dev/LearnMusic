import type { Song } from '../../../content/schema.ts';
import { teaches } from '../../generated/songs.ts';
import { usePreferences } from '../../storage/preferences.ts';
import { useProgress } from '../../storage/progress.ts';
import { stillToLearn } from './library.ts';

/** For the chosen instrument, what each song still needs. Never stored, always worked out. */
export function useReadiness() {
  const { instrument } = usePreferences();
  const { done } = useProgress();
  return {
    instrument,
    missing: (song: Song) => stillToLearn(song, instrument, done, teaches) ?? [],
  };
}

/** Whether a finished lesson on the chosen instrument teaches something, such as "technique:hands-together". */
export function useLearned(thing: string): boolean {
  const { instrument } = usePreferences();
  const { done } = useProgress();
  return Object.entries(teaches).some(([id, things]) => id.startsWith(`${instrument}-`) && done.has(id) && things.includes(thing));
}
