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
