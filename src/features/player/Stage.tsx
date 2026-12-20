import type { ReactNode } from 'react';
import { useMedia } from '../../app/useMedia.ts';
import { useBox, type Box } from '../../diagrams/useBox.ts';

interface Props {
  /** How tall it is, as classes. By default `--neck`, or the height that is left on a phone held sideways. */
  height?: string;
  className?: string;
  /** `wide` is set where the neck should lie on its side. */
  children: (box: Box, wide: boolean) => ReactNode;
}

/** A phone held sideways. The same as `short:` in index.css. */
const SHORT = '(orientation: landscape) and (min-width: 33rem) and (max-height: 30rem)';

/** The space for the neck or the keys. The picture is drawn to fill it. */
export function Stage({ height = 'h-(--neck) short:h-auto short:grow', className = '', children }: Props) {
  const [ref, box] = useBox<HTMLDivElement>({ width: 390, height: 280 });
  const short = useMedia(SHORT);
  return (
    <div ref={ref} className={`relative overflow-hidden bg-lane ${height} ${className}`}>
      {children(box, short || box.width >= 640)}
    </div>
  );
}

/** Keeps a picture from changing the size of the stage. */
export const filled = 'absolute inset-0 size-full';
