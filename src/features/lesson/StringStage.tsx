import type { ReactNode } from 'react';
import { useMedia } from '../../app/useMedia.ts';
import type { Box } from '../../diagrams/useBox.ts';
import { Stage } from '../player/Stage.tsx';

interface Props {
  height?: string;
  /** `edges` is set where the neck does not reach the edge of the screen. */
  children: (box: Box, edges: boolean) => ReactNode;
}

/** The space for the six open strings, among words. On a phone it runs to the edges of the screen. */
export function StringStage({ height = 'h-56 short:h-48', children }: Props) {
  const edges = useMedia('(min-width: 48rem), (orientation: landscape)');
  return (
    <div className={edges ? '' : '-mx-4'}>
      <Stage height={height}>{(box) => children(box, edges)}</Stage>
    </div>
  );
}
