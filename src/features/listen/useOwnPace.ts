import { useState } from 'react';
import { noteVerdict } from '../../music/hearing.ts';
import type { MelodyNote } from '../player/melody.ts';
import { finished, fromTheStart, heard, skip } from './ownPace.ts';
import { useListening } from './useListening.ts';

/** Listens for each note of a melody in turn, as slowly as the student likes. */
export function useOwnPace(notes: readonly MelodyNote[]) {
  const [pace, setPace] = useState(fromTheStart);
  const done = finished(pace, notes.length);
  const waiting = notes[pace.at];
  // With nothing left to listen for, the microphone closes by itself.
  const listening = useListening(done ? null : 'note', ({ pitch }) => {
    if (waiting) setPace(heard(pace, noteVerdict(waiting.note, pitch)));
  });

  return {
    ...listening,
    pace,
    done,
    waiting,
    skip: () => setPace(skip(pace)),
    /** Back to the first note, such as for other bars. */
    reset: () => setPace(fromTheStart),
    /** Back to the first note. Opens the microphone again if it was closed, so call it from a tap. */
    restart: () => {
      setPace(fromTheStart);
      if (listening.status === 'off' || listening.status === 'refused') void listening.start();
    },
  };
}

export type OwnPaceListening = ReturnType<typeof useOwnPace>;
