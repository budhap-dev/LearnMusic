import { useEffect, useRef } from 'react';
import { Icon } from '../../app/components/icons.tsx';

interface Props {
  parts: readonly { label: string; bars: number }[];
  /** The part being played. */
  current: number;
  /** How much of it has been played, from 0 to 1. */
  progress: number;
  /** The part that goes round, or -1 for the whole song. */
  only: number;
  onChoose: (part: number) => void;
}

/** The parts of a song, each as wide as its number of bars. Pressing one repeats it. */
export function SongParts({ parts, current, progress, only, onChoose }: Props) {
  const strip = useRef<HTMLDivElement>(null);

  // A long song does not fit. Move the strip alone, not the page, to show the current part.
  useEffect(() => {
    const element = strip.current;
    const part = element?.children[current] as HTMLElement | undefined;
    if (element && part) element.scrollLeft = part.offsetLeft - (element.clientWidth - part.offsetWidth) / 2;
  }, [current]);

  return (
    <div
      ref={strip}
      role="group"
      aria-label="Parts of the song. Press one to repeat it."
      className="relative flex gap-0.75 overflow-x-auto [scrollbar-width:none]"
    >
      {parts.map(({ label, bars }, i) => {
        const now = i === current;
        return (
          <button
            key={i}
            type="button"
            aria-pressed={i === only}
            aria-current={now || undefined}
            onClick={() => onChoose(i === only ? -1 : i)}
            style={{ flexGrow: bars }}
            className={`relative flex min-h-11 min-w-max basis-0 cursor-pointer items-center justify-center gap-1 overflow-hidden rounded-lg px-2 text-sm font-bold whitespace-nowrap sm:text-base ${
              now ? 'bg-text text-on-text' : 'bg-tint'
            }`}
          >
            {i === only && <Icon name="again" className="size-4" />}
            {label}
            {now && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-1.25 origin-left bg-on-text/60"
                style={{ transform: `scaleX(${progress})` }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
