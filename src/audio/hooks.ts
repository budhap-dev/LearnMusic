import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { beatNow, getState, load, setBpm, stop, subscribe } from './transport.ts';
import type { Track } from './track.ts';

export const useTransport = () => useSyncExternalStore(subscribe, getState);

/**
 * Reads the music's position on every animation frame. `select` turns the beat into
 * what the component draws, and the component updates only when that value changes.
 * The beat is null when stopped, and negative during the count-in.
 */
export function useBeat<T extends string | number | boolean | null>(
  select: (beat: number | null) => T,
): T {
  const { status } = useTransport();
  const latest = useRef(select);
  const [value, setValue] = useState(() => select(beatNow()));

  useEffect(() => {
    latest.current = select;
  });

  useEffect(() => {
    let frame = 0;
    const read = () => {
      setValue(latest.current(beatNow()));
      if (status === 'playing') frame = requestAnimationFrame(read);
    };
    frame = requestAnimationFrame(read);
    return () => cancelAnimationFrame(frame);
  }, [status]);

  return value;
}

/**
 * Loads a track while a component is on screen, and stops it when the component goes.
 * Changing the track keeps the speed the student has chosen.
 */
export function useTrack(track: Track, bpm: number) {
  useEffect(() => setBpm(bpm), [bpm]);
  useEffect(() => {
    load(track);
    return stop;
  }, [track]);
}
