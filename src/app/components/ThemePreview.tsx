import { useEffect, useRef } from 'react';
import { Keys } from '../../diagrams/Keys.tsx';
import { Neck } from '../../diagrams/Neck.tsx';
import { paletteOf, usePreferences } from '../../storage/preferences.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';
import { useMoment } from '../useMoment.ts';
import { MOVES, themeMoves } from './themeMoves.tsx';

/** A piece of the instrument in the theme in use. Choosing a theme plays its animation here. */
export function ThemePreview() {
  const { instrument } = usePreferences();
  return <Preview key={instrument} />;
}

function Preview() {
  const preferences = usePreferences();
  const { instrument, guitarHand } = preferences;
  const palette = paletteOf(preferences);
  const still = useReducedMotion();
  const [moving, start] = useMoment(MOVES);
  const last = useRef(palette);
  useEffect(() => {
    if (last.current === palette) return;
    last.current = palette;
    if (!still) start();
  }, [palette, still, start]);
  const moves = moving ? themeMoves(palette, instrument) : undefined;

  return (
    <div data-picture className="-mx-4 md:mx-0">
      {instrument === 'guitar' ? (
        <Neck
          sideways
          length={390}
          breadth={120}
          head={24}
          frets={5}
          leftHanded={guitarHand === 'left'}
          moves={moves}
          className="w-full"
        />
      ) : (
        <Keys from="C3" to="B4" names="none" depth={150} moves={moves} className="w-full" />
      )}
    </div>
  );
}
