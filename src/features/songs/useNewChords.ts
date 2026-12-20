import { useEffect, useState } from 'react';
import type { Song } from '../../../content/schema.ts';
import { teaches } from '../../generated/songs.ts';
import { usePreferences } from '../../storage/preferences.ts';
import { useProgress } from '../../storage/progress.ts';
import { stillToLearn } from './library.ts';

const KEY = 'learnmusic:songs-opened';
/** Before the Songs page has ever been opened, only what was learned in this visit is new. */
const visit = new Date().toISOString();

function lastOpened(): string {
  try {
    return localStorage.getItem(KEY) ?? visit;
  } catch {
    return visit; // The browser blocks storage.
  }
}

/** What each song needed when the Songs page was last open, to show what was learned since. */
export function useBefore() {
  const { instrument } = usePreferences();
  const { done } = useProgress();
  const [opened] = useState(lastOpened);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, new Date().toISOString());
    } catch {
      // As above.
    }
  }, []);

  const then = { has: (id: string) => (done.get(id)?.completedAt ?? '9') <= opened };
  return (song: Song) => stillToLearn(song, instrument, then, teaches) ?? [];
}
