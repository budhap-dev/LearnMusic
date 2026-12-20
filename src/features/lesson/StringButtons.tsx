import { playNow } from '../../audio/output.ts';
import { StringLabel, StringNeck } from '../../diagrams/StringNeck.tsx';
import { openString } from '../../music/guitar.ts';
import { pitchClass } from '../../music/notes.ts';
import { usePreferences } from '../../storage/preferences.ts';
import { StringStage } from './StringStage.tsx';
import { useStrings } from './useStrings.ts';

const places: Record<number, string> = { 6: ', thickest and lowest', 1: ', thinnest and highest' };

/** The six open strings, to hear and to tune by. */
export function StringButtons() {
  const leftHanded = usePreferences().guitarHand === 'left';
  const { ringing, lit, ring } = useStrings();
  return (
    <div role="group" aria-label="Open strings">
      <StringStage>
        {(box, edges) => (
          <StringNeck box={box} edges={edges} leftHanded={leftHanded} lit={lit} ringing={ringing}>
            {(string) => (
              <button
                type="button"
                onClick={() => {
                  playNow('guitar', [openString(string)]);
                  ring([string]);
                }}
                className="absolute inset-0 flex cursor-pointer flex-col outline-pearl -outline-offset-3"
              >
                <span className="sr-only">
                  Play string {string}, {pitchClass(openString(string))}
                  {places[string]}
                </span>
                <span aria-hidden="true">
                  <StringLabel string={string} />
                </span>
              </button>
            )}
          </StringNeck>
        )}
      </StringStage>
    </div>
  );
}
