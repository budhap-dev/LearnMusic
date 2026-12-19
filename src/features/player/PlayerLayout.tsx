import { useEffect, useRef, type ReactNode } from 'react';
import { useTransport } from '../../audio/hooks.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';
import { PlayerControls } from './PlayerControls.tsx';

/**
 * Keeps the controls within reach at the bottom of a lesson, and brings the moving
 * picture to the top of the screen when the music starts.
 */
export function PlayerLayout({ children }: { children: ReactNode }) {
  const { status } = useTransport();
  const reduced = useReducedMotion();
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status !== 'playing') return;
    top.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }, [status, reduced]);

  return (
    <div ref={top} className="scroll-mt-3 space-y-3">
      {children}
      <div className="sticky bottom-[calc(var(--footer)+env(safe-area-inset-bottom))] -mx-4 bg-bg px-4 pt-2">
        <PlayerControls />
      </div>
    </div>
  );
}
