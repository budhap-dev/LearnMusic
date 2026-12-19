import { useLayoutEffect } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { usePreferences } from '../storage/preferences.ts';

/** Around every page: applies the settings that index.css reads. */
export function Root() {
  const { theme, motion, instrument } = usePreferences();

  useLayoutEffect(() => {
    Object.assign(document.documentElement.dataset, { theme, motion, instrument });
  }, [theme, motion, instrument]);

  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}
