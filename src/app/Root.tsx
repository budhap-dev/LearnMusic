import { useEffect, useLayoutEffect } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { paletteOf, usePreferences } from '../storage/preferences.ts';

/** Around every page: applies the settings that index.css reads. */
export function Root() {
  const preferences = usePreferences();
  const { theme, motion, instrument } = preferences;
  const palette = paletteOf(preferences);

  useLayoutEffect(() => {
    Object.assign(document.documentElement.dataset, { theme, palette, motion, instrument });
  }, [theme, palette, motion, instrument]);

  // The browser's own toolbar takes the colour of the page.
  useEffect(() => {
    const paintToolbar = () =>
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', getComputedStyle(document.body).backgroundColor);
    paintToolbar();
    const dark = window.matchMedia?.('(prefers-color-scheme: dark)');
    dark?.addEventListener('change', paintToolbar);
    return () => dark?.removeEventListener('change', paintToolbar);
  }, [theme, palette]);

  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}
