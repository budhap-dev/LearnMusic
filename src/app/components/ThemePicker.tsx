import { useId } from 'react';
import { paletteOf, usePreferences, type Palette } from '../../storage/preferences.ts';
import { repaint } from '../repaint.ts';
import { themes } from '../themes.ts';
import { Drawing } from './Drawing.tsx';

const ids = Object.keys(themes) as Palette[];

/** The theme for the instrument in use. Each tile is a small picture of the page and the neck. */
export function ThemePicker() {
  const name = useId();
  const preferences = usePreferences();
  const guitar = preferences.instrument === 'guitar';
  const current = paletteOf(preferences);
  return (
    <fieldset>
      <legend className="sr-only">{guitar ? 'Guitar' : 'Piano'} theme</legend>
      <p aria-hidden="true" className="mb-2 flex items-baseline justify-between gap-3">
        <span className="font-semibold">{guitar ? 'Guitar' : 'Piano'} theme</span>
        <span>{guitar ? 'Piano' : 'Guitar'} has its own</span>
      </p>
      <div className="grid grid-cols-3 gap-2">
        {ids.map((id) => {
          const { label, drawings, inlay } = themes[id];
          const chosen = id === current;
          return (
            <label
              key={id}
              data-palette={id}
              className="relative cursor-pointer rounded-xl bg-linear-160 from-bg to-bg-2 p-2.5 text-text has-focus-visible:outline-3 has-focus-visible:outline-offset-2"
            >
              <input
                type="radio"
                name={name}
                value={id}
                checked={chosen}
                onChange={(event) => repaint(event.currentTarget, { [guitar ? 'guitarPalette' : 'pianoPalette']: id })}
                className="absolute inset-0 z-10 cursor-pointer appearance-none rounded-xl outline-none forced-colors:checked:border-4"
              />
              {/* Drawn over the tile, so that a thicker border moves nothing. */}
              <span
                aria-hidden="true"
                className={`absolute inset-0 rounded-xl border-text ${chosen ? 'border-4' : 'border-2 opacity-35'}`}
              />
              <span aria-hidden="true" className="flex justify-between gap-1.5">
                <Drawing name={drawings[0]} className="h-14 min-w-0 grow md:h-20" />
                <span className="grid w-6 shrink-0 place-items-center rounded-sm bg-wood md:w-9">
                  <svg viewBox="0 0 24 24" className="w-3.5 fill-inlay md:w-5">
                    <path fillRule="evenodd" d={inlay} />
                  </svg>
                </span>
              </span>
              <span className="mt-1.5 block text-[0.9375rem] leading-tight font-bold">{label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
