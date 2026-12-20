import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import { Icon } from '../../app/components/icons.tsx';
import { addTap, TAPS_NEEDED, tempoOf } from '../../audio/follow.ts';
import { useTransport } from '../../audio/hooks.ts';
import { correctFollowing, startFollowing, stop, tapTime } from '../../audio/transport.ts';
import { useScreenAwake } from './PlayerControls.tsx';

interface TapProps {
  onTap: (time: number) => void;
  focus?: boolean;
  disabled?: boolean;
  className: string;
  children: ReactNode;
}

/** Answers as the finger or key goes down. An ordinary button waits until it comes up, which is late. */
function TapButton({ onTap, focus, disabled, className, children }: TapProps) {
  const answered = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focus) button.current?.focus({ preventScroll: true });
  }, [focus]);
  const down = (event: SyntheticEvent) => {
    answered.current = true;
    onTap(tapTime(event));
  };
  return (
    <button
      type="button"
      ref={button}
      disabled={disabled}
      onPointerDown={(event) => event.button === 0 && down(event)}
      onKeyDown={(event) => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        if (event.repeat) event.preventDefault();
        else down(event);
      }}
      // A screen reader may press the button with no finger or key.
      onClick={(event) => {
        if (!answered.current) onTap(tapTime(event));
        answered.current = false;
      }}
      className={`btn min-h-15 min-w-0 flex-1 touch-manipulation flex-col gap-0 px-2 leading-tight select-none short:min-h-12 short:px-1 short:text-sm ${className}`}
    >
      {children}
    </button>
  );
}

interface Props {
  /** The official recording, on another site. */
  recording: string;
  songBpm: number | null;
  onLeave: () => void;
}

/**
 * Keeps the chart in time with a recording that plays outside the app. The student taps the beat
 * to set the speed, then the first beat to start. Tapping a first beat again corrects both.
 */
export function FollowControls({ recording, songBpm, onLeave }: Props) {
  const playing = useTransport().status === 'playing';
  const [taps, setTaps] = useState<number[]>([]);
  const [bpm, setBpm] = useState(songBpm);
  useScreenAwake(playing);

  const tapBeat = (time: number) => {
    const next = addTap(taps, time);
    setTaps(next);
    setBpm(tempoOf(next) ?? bpm);
  };
  const tapFirst = (time: number) => {
    if (playing) setBpm(correctFollowing(time) ?? bpm);
    else if (bpm !== null) startFollowing(time, bpm);
    setTaps([]);
  };

  // Space taps the first beat, unless a control is using it.
  const latest = useRef(tapFirst);
  useEffect(() => {
    latest.current = tapFirst;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const onControl = (event.target as Element).closest('button, a, input, select, summary, dialog, [role=button]');
      if (event.key !== ' ' || event.repeat || onControl) return;
      event.preventDefault();
      latest.current(tapTime(event));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const more = TAPS_NEEDED - taps.length;
  const hint = playing
    ? 'Out of time? Tap on beat 1.'
    : taps.length > 0 && more > 0
      ? `Keep tapping: ${more} more.`
      : bpm === null
        ? 'Start it, then tap the beat.'
        : 'Press Start on the first chord.';

  return (
    <div role="group" aria-label="Play with the recording" className="mx-auto max-w-xl">
      <div className="flex items-center justify-between gap-2">
        <a
          href={recording}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-x-1.5 font-bold underline underline-offset-4 short:text-sm"
        >
          <span className="short:sr-only">Open the </span>
          <span className="short:capitalize">recording</span>
          <Icon name="away" className="size-5" />
          <span className="sr-only">(on YouTube, in a new tab)</span>
        </a>
        <button
          type="button"
          aria-label="Leave the recording"
          onClick={onLeave}
          className="-mr-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl"
        >
          <Icon name="close" className="size-6" />
        </button>
      </div>
      <p role="status" className="pb-2 leading-snug short:pb-1 short:text-[0.8125rem]">
        {hint}
      </p>
      <div className="flex gap-2 sm:gap-4">
        {playing ? (
          <button type="button" onClick={stop} className="btn btn-quiet min-h-15 min-w-0 flex-1 px-2 short:min-h-12 short:text-sm">
            <Icon name="again" className="size-5" />
            Stop
          </button>
        ) : (
          <TapButton focus onTap={tapBeat} className="btn-quiet short:flex-[1.4] short:text-[0.8125rem]">
            Tap the beat
            <span className="text-sm font-semibold short:text-xs">{bpm === null ? 'No speed yet' : `Speed ${Math.round(bpm)}`}</span>
          </TapButton>
        )}
        <TapButton onTap={tapFirst} disabled={bpm === null} className="btn-primary text-lg">
          {playing ? 'Back in time' : 'Start'}
        </TapButton>
      </div>
    </div>
  );
}
