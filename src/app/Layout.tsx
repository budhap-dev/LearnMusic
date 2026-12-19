import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router';
import { InstrumentSwitch } from './components/InstrumentSwitch.tsx';
import { APP_NAME } from './name.ts';
import { Logo } from './components/Logo.tsx';
import { MainNav } from './components/MainNav.tsx';
import { UpdateNotice } from './components/UpdateNotice.tsx';
import { Scene } from './components/Scene.tsx';

/** The header and navigation. Lessons leave these out. */
export function Layout() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const lastPath = useRef(pathname);

  // After a page change, keyboard and screen reader users start at the new content.
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      {/* The theme's picture, very faint, behind every page. */}
      <div aria-hidden="true" className="page-sky fixed inset-0 -z-10 overflow-hidden">
        <Scene key={pathname} className="tint absolute inset-x-0 bottom-0 h-1/2 w-full overflow-visible" />
      </div>
      <a
        href="#main"
        className="fixed top-2 left-2 z-30 -translate-y-20 rounded-lg bg-text px-4 py-3 font-semibold text-bg focus:translate-y-0"
      >
        Skip to content
      </a>
      <header className="bar flex flex-wrap items-center justify-between gap-2 px-safe py-2">
        <span className="flex items-center gap-2 font-heading text-lg font-bold md:text-2xl">
          <Logo className="size-7 md:size-9" />
          {APP_NAME}
        </span>
        {/* The smallest phones have no room for the icons as well as the words. */}
        <div className="max-[24.25rem]:[&_svg]:hidden">
          <InstrumentSwitch />
        </div>
      </header>
      <div className="grow md:grid md:grid-cols-[14rem_1fr]">
        <MainNav />
        <main
          ref={main}
          id="main"
          tabIndex={-1}
          className="px-safe pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] outline-none md:p-8"
        >
          <UpdateNotice />
          <div key={pathname} className="animate-page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
