import { useId } from 'react';
import { setPreferences, usePreferences, type Palette } from '../../storage/preferences.ts';
import { Icon } from './icons.tsx';
import { Scene } from './Scene.tsx';

const themes: [Palette, string][] = [
  ['sunset', 'Sunset stage'],
  ['neon', 'Neon synth'],
  ['lounge', 'Vinyl lounge'],
  ['campfire', 'Campfire'],
  ['blossom', 'Blossom'],
];

/** A choice of themes, each shown with its own picture, colours, icons and button shape. */
export function ThemePicker() {
  const name = useId();
  const { palette } = usePreferences();
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">Theme</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {themes.map(([id, label]) => {
          const chosen = id === palette;
          return (
            <label
              key={id}
              data-palette={id}
              className={`relative flex cursor-pointer flex-col overflow-hidden rounded-(--r-card) border-4 bg-surface text-text has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-text ${
                chosen ? 'border-accent' : 'border-lane'
              }`}
            >
              <input
                type="radio"
                name={name}
                value={id}
                checked={chosen}
                onChange={() => setPreferences({ palette: id })}
                className="absolute inset-0 z-10 cursor-pointer appearance-none outline-none forced-colors:checked:border-4"
              />
              <span aria-hidden="true" className="relative block h-24 bg-linear-135 from-accent to-blend text-on-accent">
                <Scene palette={id} className="absolute inset-0 size-full" />
              </span>
              <span className="flex min-h-12 items-center justify-between gap-1 px-3 pt-2 leading-tight font-bold">
                {label}
                {chosen && (
                  <span className="grid size-6 shrink-0 place-items-center rounded-(--r-mark) bg-accent text-on-accent">
                    <Icon name="check" palette={id} className="size-4" />
                  </span>
                )}
              </span>
              <span aria-hidden="true" className="flex gap-1.5 px-3 pt-1 pb-3">
                <span className="grid h-8 grow place-items-center rounded-(--r-btn) bg-guitar text-on-accent">
                  <Icon name="guitar" palette={id} className="size-5" />
                </span>
                <span className="grid h-8 grow place-items-center rounded-(--r-btn) bg-piano text-on-accent">
                  <Icon name="piano" palette={id} className="size-5" />
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
