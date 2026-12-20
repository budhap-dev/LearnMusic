import { useEffect, useState } from 'react';
import { paletteOf, usePreferences } from '../../storage/preferences.ts';
import { themes, tilt } from '../themes.ts';
import { Drawing } from './Drawing.tsx';

/** Main drawing low on the right, the second near the top right, and two small ones in the gaps. */
const places = [
  '-right-10 bottom-16 size-68 md:right-[4%] md:bottom-[4%] md:size-118 short:right-4 short:bottom-0 short:size-60',
  '-right-4 top-16 size-34 md:right-[6%] md:top-20 md:size-58 short:right-[45%] short:top-2',
  'right-3 top-[43%] size-20 md:right-auto md:left-[46%] md:top-[14%] md:size-32 short:hidden',
  'hidden md:block md:left-[36%] md:bottom-[7%] md:size-36 short:hidden',
];

/** On the desktop Learn page the neck fills the bottom half, so all four go above it. */
const placesAboveNeck = [
  '-right-10 bottom-16 size-68 lg:right-auto lg:left-[42%] lg:bottom-auto lg:top-12 lg:size-110 short:right-4 short:bottom-0 short:size-60',
  '-right-4 top-32 size-34 lg:right-[4%] lg:top-28 lg:size-58 short:right-[45%] short:top-2',
  'hidden lg:block lg:left-[23%] lg:top-82 lg:size-38 short:hidden',
  'hidden lg:block lg:left-[66%] lg:top-80 lg:size-38 short:hidden',
];

/** Whether the drawings have moved in this visit. */
let seen = false;

/**
 * The theme's drawings, very faint, behind a page. Never in a lesson or a song, where
 * nothing may compete with the neck. The opacity is set once, so overlaps get no darker.
 * They move when they are first seen in a visit, and when the theme changes.
 */
export function Backdrop({ aboveNeck = false }: { aboveNeck?: boolean }) {
  const palette = paletteOf(usePreferences());
  const [shown, setShown] = useState(() => ({ palette, moves: !seen }));
  if (shown.palette !== palette) setShown({ palette, moves: true });
  useEffect(() => {
    seen = true;
  }, []);
  return (
    <div aria-hidden="true" className="backdrop pointer-events-none fixed inset-0 -z-1 overflow-hidden opacity-(--picture)">
      {themes[palette].drawings.map((name, i) => (
        <div key={name} className={`absolute ${(aboveNeck ? placesAboveNeck : places)[i]}`}>
          <div
            className={`size-full ${shown.moves ? 'decor animate-drift-in' : ''}`}
            style={shown.moves ? { animationDelay: `${i * 80}ms` } : undefined}
          >
            <div className="size-full" style={{ rotate: `${tilt[name] ?? 0}deg` }}>
              <Drawing name={name} className={`size-full ${shown.moves && i === 0 ? `decor ${themes[palette].move}` : ''}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
