import { useCallback, useEffect, useRef, useState } from 'react';
import { hasMicrophone, MIC_SAMPLES, openMicrophone, type Microphone } from '../../audio/microphone.ts';
import { detectPitch } from '../../music/pitch.ts';
import { IN_TUNE, readingOf, type Reading } from './tuning.ts';

export type TunerStatus = 'off' | 'asking' | 'listening' | 'refused' | 'missing';

/** Listen about twelve times a second. Often enough to follow a peg, and easy on a phone. */
const EVERY = 80;
/** The last reading stays for a moment after the string fades, so there is time to look. */
const HOLD = 2500;
/** How many readings in a row must be in tune before a string is ticked. */
const STEADY = 5;

export function useTuner(chosen: number | null) {
  const [status, setStatus] = useState<TunerStatus>(() => (hasMicrophone() ? 'off' : 'missing'));
  const [reading, setReading] = useState<Reading | null>(null);
  const [tuned, setTuned] = useState<readonly number[]>([]);
  /** A number for each string, which goes up each time a new note is heard on it. */
  const [ringing, setRinging] = useState<Readonly<Partial<Record<number, number>>>>({});
  const microphone = useRef<Microphone>(undefined);
  const onPage = useRef(true);

  const stop = useCallback(() => {
    microphone.current?.close();
    microphone.current = undefined;
    setReading(null);
    setStatus((now) => (now === 'listening' ? 'off' : now));
  }, []);

  const start = useCallback(async () => {
    setStatus('asking');
    try {
      const opened = await openMicrophone();
      // The student may have left while the browser was asking.
      if (!onPage.current) return opened.close();
      microphone.current = opened;
      setTuned([]);
      setStatus('listening');
    } catch (error) {
      setStatus((error as Partial<Error>).name === 'NotFoundError' ? 'missing' : 'refused');
    }
  }, []);

  useEffect(() => {
    onPage.current = true;
    // Never listen while the app is out of sight.
    const onHide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      onPage.current = false;
      document.removeEventListener('visibilitychange', onHide);
      stop();
    };
  }, [stop]);

  useEffect(() => {
    const open = microphone.current;
    if (status !== 'listening' || !open) return;
    const samples = new Float32Array(MIC_SAMPLES);
    let recent: number[] = [];
    let lastLook = 0;
    let lastHeard = 0;
    let steady = 0;
    let sounding = false;
    let frame = requestAnimationFrame(function look(now) {
      frame = requestAnimationFrame(look);
      if (now - lastLook < EVERY) return;
      lastLook = now;
      open.read(samples);
      const heard = detectPitch(samples, open.sampleRate);
      if (heard === null) {
        if (now - lastHeard > HOLD) setReading(null);
        if (now - lastHeard > 400) {
          recent = [];
          sounding = false;
        }
        steady = 0;
        return;
      }
      lastHeard = now;
      // A jump means a new string, so forget the old one.
      const last = recent.at(-1);
      if (last && Math.abs(Math.log2(heard / last)) > 0.15) {
        recent = [];
        sounding = false;
      }
      recent = [...recent.slice(-4), heard];
      const next = readingOf(recent, chosen);
      if (!next) return;
      setReading(next);
      // The first reading of a note, because older ones are forgotten when a string is plucked.
      if (!sounding) setRinging((all) => ({ ...all, [next.string]: (all[next.string] ?? 0) + 1 }));
      sounding = true;
      steady = Math.abs(next.cents) <= IN_TUNE ? steady + 1 : 0;
      if (steady >= STEADY) setTuned((all) => (all.includes(next.string) ? all : [...all, next.string]));
    });
    return () => cancelAnimationFrame(frame);
  }, [status, chosen]);

  return { status, reading, tuned, ringing, start, stop };
}
