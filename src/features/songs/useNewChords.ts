import { useEffect, useState } from 'react';
import type { Song } from '../../../content/schema.ts';
import { teaches } from '../../generated/songs.ts';
import { usePreferences } from '../../storage/preferences.ts';
import { useProgress } from '../../storage/progress.ts';
import { setSongsOpened, songsOpened } from '../../storage/songsOpened.ts';
import { stillToLearn } from './library.ts';

/** Before the Songs page has ever been opened, only what was learned in this visit is new. */
const visit = new Date().toISOString();

/** What each song needed when the Songs page was last open, to show what was learned since. */
export function useBefore() {
  const { instrument } = usePreferences();
  const { done } = useProgress();
  const [opened] = useState(() => songsOpened() ?? visit);

  useEffect(() => setSongsOpened(new Date().toISOString()), []);

  const then = { has: (id: string) => (done.get(id)?.completedAt ?? '9') <= opened };
  return (song: Song) => stillToLearn(song, instrument, then, teaches) ?? [];
}
