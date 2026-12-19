import { useTransport } from '../../audio/hooks.ts';
import { pause, setBpm, setMetronome, start, stop } from '../../audio/transport.ts';

const round = 'grid size-12 place-items-center rounded-full bg-surface text-2xl font-bold border-2 border-muted';

/** Play, speed and metronome. The same on every screen with moving music. */
export function PlayerControls() {
  const { status, bpm, metronome } = useTransport();
  const playing = status === 'playing';

  return (
    <div role="group" aria-label="Player" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
      <button
        type="button"
        onClick={playing ? pause : start}
        className="flex min-h-14 min-w-32 items-center justify-center gap-2 rounded-full bg-accent px-6 text-lg font-bold text-on-accent"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="currentColor">
          <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'} />
        </svg>
        {playing ? 'Pause' : 'Play'}
      </button>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Slower" className={round} onClick={() => setBpm(bpm - 5)}>
          −
        </button>
        <output aria-label="Speed" className="w-18 text-center leading-tight">
          <span className="block text-xl font-bold">{bpm}</span>
          <span className="block text-sm text-muted">beats a minute</span>
        </output>
        <button type="button" aria-label="Faster" className={round} onClick={() => setBpm(bpm + 5)}>
          +
        </button>
      </div>
      <button
        type="button"
        onClick={stop}
        disabled={status === 'stopped'}
        className="min-h-11 rounded-full px-3 font-semibold underline disabled:text-muted disabled:no-underline"
      >
        Start again
      </button>
      <label className="flex min-h-11 items-center gap-2 font-semibold">
        <input
          type="checkbox"
          checked={metronome}
          onChange={(event) => setMetronome(event.target.checked)}
          className="size-6 accent-(--accent)"
        />
        Click
      </label>
    </div>
  );
}
