import { useCallback, useEffect, useRef, useState } from 'react';
import { hasMicrophone, MIC_SAMPLES, openMicrophone, type Microphone } from '../../audio/microphone.ts';
import { CHORD_SAMPLES, strengthsOf, type Heard } from '../../music/hearing.ts';
import { frequency } from '../../music/notes.ts';
import { detectPitch } from '../../music/pitch.ts';

export type ListenStatus = 'off' | 'asking' | 'room' | 'waiting' | 'hearing' | 'refused' | 'missing';

/** How long to listen to the empty room first, to know how loud it is. In milliseconds. */
const ROOM = 1200;
/** The newest sound, to notice a pluck. About 20 ms. */
const SHORT = 1024;
/** The scratch of the pick is over, and a note is steady. */
const SETTLED = 100;
/** A whole chord sample, which is 340 ms long, has started after the pluck. */
const COMPLETE = 480;
/** After a sound, strings are still being stopped and fingers moved. */
const REST = 500;

const loudness = (samples: Float32Array) => Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
const middleOf = (numbers: number[]) => [...numbers].sort((a, b) => a - b)[Math.floor(numbers.length / 2)];

/**
 * Waits for a sound, measures it, and hands over the numbers. The sound itself is forgotten.
 * It stops when there is nothing left to listen for, and `kind` is null.
 * Used by the listening trial and by songs played at the student's own pace.
 */
export function useListening(kind: 'note' | 'chord' | null, onHeard: (heard: Heard) => void) {
  const [status, setStatus] = useState<ListenStatus>(() => (hasMicrophone() ? 'off' : 'missing'));
  const [sampleRate, setSampleRate] = useState(0);
  const microphone = useRef<Microphone>(undefined);
  const onPage = useRef(true);
  /** Moves with the sound, so that it is clear that the app hears something. */
  const meter = useRef<HTMLDivElement>(null);
  const latest = useRef({ kind, onHeard });
  useEffect(() => {
    latest.current = { kind, onHeard };
  });

  const stop = useCallback(() => {
    microphone.current?.close();
    microphone.current = undefined;
    setStatus((now) => (now === 'missing' || now === 'refused' ? now : 'off'));
  }, []);

  const start = useCallback(async () => {
    setStatus('asking');
    try {
      const opened = await openMicrophone(CHORD_SAMPLES);
      // The page may have been left while the browser was asking.
      if (!onPage.current) return opened.close();
      microphone.current = opened;
      setSampleRate(opened.sampleRate);
      setStatus('room');
    } catch (error) {
      setStatus((error as Partial<Error>).name === 'NotFoundError' ? 'missing' : 'refused');
    }
  }, []);

  useEffect(() => {
    onPage.current = true;
    const onHide = () => {
      if (document.hidden) stop(); // Never listen while the app is out of sight.
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      onPage.current = false;
      document.removeEventListener('visibilitychange', onHide);
      stop();
    };
  }, [stop]);

  const on = status === 'room' || status === 'waiting' || status === 'hearing';
  useEffect(() => {
    const open = microphone.current;
    if (!on || !open) return;
    const samples = new Float32Array(CHORD_SAMPLES);
    const newest = samples.subarray(-SHORT);
    const forPitch = samples.subarray(-MIC_SAMPLES);
    const began = performance.now();
    let room: number[] = [];
    let floor = 0;
    let before: number[] = [];
    let struck = 0;
    let loudest = 0;
    let pitches: (number | null)[] = [];
    let restUntil = 0;

    let frame = requestAnimationFrame(function look(now) {
      frame = requestAnimationFrame(look);
      open.read(samples);
      const level = loudness(newest);
      if (meter.current) meter.current.style.transform = `scaleX(${Math.min(1, Math.sqrt(level) * 1.6)})`;

      if (now - began < ROOM) {
        room.push(level);
        return;
      }
      if (floor === 0) {
        // Well above the usual noise, but not so high that a quiet guitar is missed.
        floor = Math.min(0.02, Math.max(0.003, (middleOf(room) ?? 0) * 4));
        room = [];
        setStatus('waiting');
      }
      if (!latest.current.kind) return stop(); // Everything has been played.

      if (!struck) {
        const quietest = Math.min(...before);
        before = [...before.slice(-8), level];
        // A pluck is a jump. A string that still rings from before only gets quieter.
        if (now < restUntil || before.length < 4 || level < floor || level < quietest * 1.8) return;
        struck = now;
        loudest = level;
        pitches = [];
        setStatus('hearing');
        return;
      }

      loudest = Math.max(loudest, level);
      const since = now - struck;
      if (latest.current.kind === 'note' && since > SETTLED + (MIC_SAMPLES / open.sampleRate) * 1000) {
        const hertz = detectPitch(forPitch, open.sampleRate);
        pitches.push(hertz && 69 + 12 * Math.log2(hertz / frequency('A4')));
      }
      if (since < COMPLETE) return;
      struck = 0;
      before = [];
      restUntil = now + REST;
      setStatus('waiting');
      // A knock or a squeak is over by now, so it does not count.
      if (loudness(forPitch) < Math.max(floor / 2, loudest * 0.04)) return;
      if (latest.current.kind === 'chord') {
        const strengths = strengthsOf(samples, open.sampleRate);
        if (strengths) latest.current.onHeard({ level: loudest, strengths });
        return;
      }
      const clear = pitches.filter((pitch) => pitch !== null);
      // Clear at least half of the time, or the app should not claim to know.
      latest.current.onHeard({ level: loudest, pitch: clear.length * 2 >= pitches.length ? (middleOf(clear) ?? null) : null });
    });
    return () => cancelAnimationFrame(frame);
  }, [on, stop]);

  return { status, on, sampleRate, meter, start, stop };
}
