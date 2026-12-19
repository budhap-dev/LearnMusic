import { useEffect, useLayoutEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { usePreferences } from '../storage/preferences.ts';
import { InstrumentSwitch } from './components/InstrumentSwitch.tsx';
import { MainNav } from './components/MainNav.tsx';

export function Layout() {
  const { theme, motion, instrument } = usePreferences();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const lastPath = useRef(pathname);

  // index.css reads these attributes.
  useLayoutEffect(() => {
    Object.assign(document.documentElement.dataset, { theme, motion, instrument });
  }, [theme, motion, instrument]);

  // After a page change, keyboard and screen reader users start at the new content.
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="fixed top-2 left-2 z-20 -translate-y-20 rounded-lg bg-text px-4 py-3 font-semibold text-bg focus:translate-y-0"
      >
        Skip to content
      </a>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-muted/40 bg-surface px-4 py-2">
        <span className="font-heading text-lg font-bold md:text-xl">LearnMusic</span>
        <InstrumentSwitch />
      </header>
      <div className="grow md:grid md:grid-cols-[14rem_1fr]">
        <MainNav />
        <main
          ref={main}
          id="main"
          tabIndex={-1}
          className="px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] outline-none md:p-8"
        >
          <div key={pathname} className="animate-page-enter">
            <Outlet />
          </div>
        </main>
      </div>
      <ScrollRestoration />
    </div>
  );
}
