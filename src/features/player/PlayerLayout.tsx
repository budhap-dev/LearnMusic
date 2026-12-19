import { useEffect, useRef, type ReactNode } from 'react';
import { useTransport } from '../../audio/hooks.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';
import { PlayerControls } from './PlayerControls.tsx';

interface Props {
  /** The beats of one bar, shown above the controls. */
  count: ReactNode;
  children: ReactNode;
}

/**
 * Keeps the controls within reach at the bottom of a lesson, and brings the moving
 * picture to the top of the screen when the music starts. On a phone held sideways,
 * the count and controls move to the right so that nothing covers the picture.
 */
export function PlayerLayout({ count, children }: Props) {
  const { status } = useTransport();
  const reduced = useReducedMotion();
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status !== 'playing') return;
    top.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }, [status, reduced]);

  return (
    <div
      ref={top}
      className="scroll-mt-3 space-y-3 short:grid short:grid-cols-[minmax(0,1fr)_12rem] short:grid-rows-[auto_1fr] short:gap-x-5 short:gap-y-2 short:space-y-0"
    >
      <div className="space-y-3 short:row-span-2 short:space-y-2">{children}</div>
      {count}
      <div className="sticky bottom-[calc(var(--footer)+env(safe-area-inset-bottom))] paint -mx-4 px-4 pt-2 short:static short:mx-0 short:bg-none short:p-0">
        <PlayerControls />
      </div>
    </div>
  );
}
