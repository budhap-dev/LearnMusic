// When the Songs page was last open, to show which chords were learned since.
const KEY = 'learnmusic:songs-opened';

/** Null if it never was, or if the browser blocks storage. */
export function songsOpened(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** Remembers a moment, or forgets it. */
export function setSongsOpened(when: string | null) {
  try {
    if (when) localStorage.setItem(KEY, when);
    else localStorage.removeItem(KEY);
  } catch {
    // The browser blocks storage, so there is nothing to keep or remove.
  }
}
