import { useEffect, useRef, type ReactNode } from 'react';
import { useTransport } from '../../audio/hooks.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';

interface Props {
  /** A song has the whole screen. In a lesson, the player is one part of the page. */
  page?: boolean;
  /** The title, and the button for setting up. */
  head?: ReactNode;
  /** The parts of the song. */
  parts?: ReactNode;
  /** The chord to play now and the one after it. */
  now?: ReactNode;
  controls: ReactNode;
  /** The neck or the keys, and the lane. */
  children: ReactNode;
}

/**
 * Where everything goes while music plays. The places are in index.css: one column on a phone,
 * the moving pictures on the right when it is held sideways, and the whole width on a computer.
 * The controls stay within reach at the bottom, and the top comes into view when the music starts.
 */
export function PlayerLayout({ page = false, head, parts, now, controls, children }: Props) {
  const { status } = useTransport();
  const reduced = useReducedMotion();
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status !== 'playing') return;
    top.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }, [status, reduced]);

  return (
    <div ref={top} className={`player ${page ? 'player-page' : 'player-lesson'} ${parts ? 'player-parts' : ''}`}>
      {head && <div className="py-2 [grid-area:head] short:pb-0">{head}</div>}
      {parts && <div className="min-w-0 pb-2 [grid-area:parts] self-center short:py-2 roomy:pt-2">{parts}</div>}
      {now && <div className="player-now min-w-0 self-center py-3 [grid-area:now] short:py-0">{now}</div>}
      <div className="player-stage">{children}</div>
      <div className="player-controls paint">{controls}</div>
    </div>
  );
}
