import { useEffect, useRef } from 'react';
import { useTransport } from '../../audio/hooks.ts';
import { Icon } from '../../app/components/icons.tsx';
import { getState, pause, setBpm, setMetronome, start, stop } from '../../audio/transport.ts';

/** A lesson has one row of controls, so they are a little smaller. */
const square = 'btn btn-quiet min-h-0 shrink-0 p-0 text-2xl short:size-11 roomy:size-13';

const toggle = () => (getState().status === 'playing' ? pause() : start());

/** Phones on music stands must not go to sleep during a song. */
export function useScreenAwake(awake: boolean) {
  useEffect(() => {
    if (!awake || !('wakeLock' in navigator)) return;
    const lock = navigator.wakeLock.request('screen').catch(() => undefined);
    return () => void lock.then((held) => held?.release());
  }, [awake]);
}

export function ClickBox() {
  const { metronome } = useTransport();
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
      <input
        type="checkbox"
        checked={metronome}
        onChange={(event) => setMetronome(event.target.checked)}
        className="size-6 shrink-0 accent-(--text)"
      />
      Click on each beat
    </label>
  );
}

interface Props {
  /** The speed of the song itself, when it is known. */
  songBpm?: number | null;
  /** A song has room for a wide Play button, and has the click in Set up. */
  page?: boolean;
  click?: boolean;
  /** Puts the focus on Play, when these controls take the place of others. */
  focus?: boolean;
}

/** Play and speed. The same on every screen with moving music. Space plays and pauses. */
export function PlayerControls({ songBpm, page = false, click = true, focus }: Props) {
  const { status, bpm } = useTransport();
  const playing = status === 'playing';
  const step = `${square} ${page ? 'size-12' : 'size-11'}`;
  const play = useRef<HTMLButtonElement>(null);
  useScreenAwake(playing);

  useEffect(() => {
    if (focus) play.current?.focus({ preventScroll: true });
  }, [focus]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const onControl = (event.target as Element).closest('button, a, input, select, summary, dialog, [role=button]');
      if (event.key !== ' ' || event.repeat || onControl) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div role="group" aria-label="Player" className={page ? 'mx-auto max-w-xl' : 'mx-auto max-w-md'}>
      <div className={`flex items-center gap-2 short:flex-wrap ${page ? 'flex-wrap sm:flex-nowrap sm:gap-4 short:flex-wrap short:gap-2' : ''}`}>
        <div className="flex items-center gap-1 short:w-full short:justify-between">
          <button type="button" aria-label="Slower" className={step} onClick={() => setBpm(bpm - 5)}>
            −
          </button>
          <output aria-label="Speed" className={`text-center leading-tight ${songBpm ? (page ? 'w-21' : 'w-18') : 'w-12'}`}>
            <span className="block font-heading text-2xl font-bold">{bpm}</span>{' '}
            <span className={`block ${page ? 'text-sm' : 'text-xs'} short:text-xs`}>
              {songBpm ? `${Math.round((bpm / songBpm) * 100)}% speed` : 'speed'}
            </span>
          </output>
          <button type="button" aria-label="Faster" className={step} onClick={() => setBpm(bpm + 5)}>
            +
          </button>
        </div>
        <button
          type="button"
          ref={play}
          onClick={toggle}
          className={`btn btn-primary min-w-24 grow px-2 short:min-h-12 ${
            page ? 'min-h-16 text-xl max-sm:order-last max-sm:w-full short:order-none short:w-auto' : 'min-h-13'
          }`}
        >
          <Icon name={playing ? 'pause' : 'play'} className="size-5" />
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          aria-label="Start again"
          onClick={stop}
          disabled={status === 'stopped'}
          className={`${step} ${page ? 'max-sm:ml-auto short:ml-0' : ''}`}
        >
          <Icon name="again" />
        </button>
      </div>
      {click && <ClickBox />}
    </div>
  );
}
