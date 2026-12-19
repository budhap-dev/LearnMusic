import { useLayoutEffect } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { usePreferences } from '../storage/preferences.ts';

/** Around every page: applies the settings that index.css reads. */
export function Root() {
  const { theme, palette, motion, instrument } = usePreferences();

  useLayoutEffect(() => {
    Object.assign(document.documentElement.dataset, { theme, palette, motion, instrument });
  }, [theme, palette, motion, instrument]);

  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}
