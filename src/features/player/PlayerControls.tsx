import { useEffect } from 'react';
import { useTransport } from '../../audio/hooks.ts';
import { getState, pause, setBpm, setMetronome, start, stop } from '../../audio/transport.ts';

const round =
  'grid size-12 shrink-0 place-items-center rounded-full border-2 border-muted bg-surface text-2xl font-bold';

const toggle = () => (getState().status === 'playing' ? pause() : start());

/** Phones on music stands must not go to sleep during a song. */
function useScreenAwake(awake: boolean) {
  useEffect(() => {
    if (!awake || !('wakeLock' in navigator)) return;
    const lock = navigator.wakeLock.request('screen').catch(() => undefined);
    return () => void lock.then((held) => held?.release());
  }, [awake]);
}

/** Play, speed and metronome. The same on every screen with moving music. Space plays and pauses. */
export function PlayerControls() {
  const { status, bpm, metronome } = useTransport();
  const playing = status === 'playing';
  useScreenAwake(playing);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const onControl = (event.target as Element).closest('button, a, input, select, summary, [role=button]');
      if (event.key !== ' ' || event.repeat || onControl) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div role="group" aria-label="Player" className="mx-auto max-w-md space-y-1">
      <div className="flex items-center justify-between gap-2 short:flex-wrap">
        <button type="button" aria-label="Slower" className={round} onClick={() => setBpm(bpm - 5)}>
          −
        </button>
        <output aria-label="Speed" className="w-14 text-center leading-tight">
          <span className="block text-2xl font-bold">{bpm}</span>
          <span className="block text-sm text-muted">speed</span>
        </output>
        <button type="button" aria-label="Faster" className={round} onClick={() => setBpm(bpm + 5)}>
          +
        </button>
        <button
          type="button"
          onClick={toggle}
          className="flex min-h-14 w-34 items-center justify-center gap-2 rounded-full short:min-h-12 short:w-full bg-accent text-lg font-bold text-on-accent"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="currentColor">
            <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'} />
          </svg>
          {playing ? 'Pause' : 'Play'}
        </button>
      </div>
      <div className="flex items-center justify-between short:flex-col short:items-start">
        <label className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
          <input
            type="checkbox"
            checked={metronome}
            onChange={(event) => setMetronome(event.target.checked)}
            className="size-6 accent-(--accent)"
          />
          Click on each beat
        </label>
        <button
          type="button"
          onClick={stop}
          disabled={status === 'stopped'}
          className="min-h-11 px-2 font-semibold underline disabled:text-muted disabled:no-underline"
        >
          Start again
        </button>
      </div>
    </div>
  );
}
