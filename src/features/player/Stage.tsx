import type { ReactNode } from 'react';
import { useMedia } from '../../app/useMedia.ts';
import { useBox, type Box } from '../../diagrams/useBox.ts';

interface Props {
  /** Takes all the height that is left, in place of the usual height. */
  fill?: boolean;
  className?: string;
  /** `wide` is set where the neck should lie on its side. */
  children: (box: Box, wide: boolean) => ReactNode;
}

/** A phone held sideways. The same as `short:` in index.css. */
const SHORT = '(orientation: landscape) and (min-width: 33rem) and (max-height: 30rem)';

/** The space for the neck or the keys. The picture is drawn to fill it. */
export function Stage({ fill, className = '', children }: Props) {
  const [ref, box] = useBox<HTMLDivElement>({ width: 390, height: 280 });
  const short = useMedia(SHORT);
  return (
    <div ref={ref} className={`relative overflow-hidden bg-lane ${fill ? 'grow' : 'h-(--neck) short:h-auto short:grow'} ${className}`}>
      {children(box, short || box.width >= 640)}
    </div>
  );
}

/** Keeps a picture from changing the size of the stage. */
export const filled = 'absolute inset-0 size-full';
