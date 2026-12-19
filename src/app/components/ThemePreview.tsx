import { Keys } from '../../diagrams/Keys.tsx';
import { Neck } from '../../diagrams/Neck.tsx';
import { usePreferences } from '../../storage/preferences.ts';

/** A piece of the instrument in the theme in use. */
export function ThemePreview() {
  const { instrument, guitarHand } = usePreferences();
  return (
    <div className="-mx-4 md:mx-0">
      {instrument === 'guitar' ? (
        <Neck sideways length={390} breadth={120} head={24} frets={5} leftHanded={guitarHand === 'left'} className="w-full" />
      ) : (
        <Keys from="C3" to="B4" names="none" depth={150} className="w-full" />
      )}
    </div>
  );
}
