import { useEffect, useState } from 'react';
import { playTune } from '../../audio/tune.ts';
import { openString } from '../../music/guitar.ts';
import type { Instrument } from '../../storage/preferences.ts';
import { keysFor, stringOf } from './steps.ts';

/** What a finished stage sounds like: the open string each note sits on, or its own key. */
export const tuneOf = (instrument: Instrument, steps: number): string[] =>
  instrument === 'guitar' ? Array.from({ length: steps }, (_, i) => openString(stringOf(i + 1))) : keysFor(steps);

/** Plays the tune of a stage once while `playing` is set. Gives the step being heard, from 0. */
export function useStageTune(instrument: Instrument, steps: number, playing: boolean, onEnd: () => void) {
  const [step, setStep] = useState<number | null>(null);

  useEffect(() => {
    if (!playing) return;
    const tune = playTune(instrument, tuneOf(instrument, steps));
    let frame = requestAnimationFrame(function look() {
      const now = tune?.noteNow() ?? null;
      setStep(now !== null && now >= 0 ? now : null);
      if (now === null) onEnd();
      else frame = requestAnimationFrame(look);
    });
    return () => {
      cancelAnimationFrame(frame);
      tune?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once each time it starts
  }, [playing]);

  return playing ? step : null;
}
