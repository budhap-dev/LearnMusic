import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Backdrop } from './components/Backdrop.tsx';
import { InstrumentSwitch } from './components/InstrumentSwitch.tsx';
import { APP_NAME } from './name.ts';
import { Logo } from './components/Logo.tsx';
import { MainNav } from './components/MainNav.tsx';
import { UpdateNotice } from './components/UpdateNotice.tsx';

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
      <Backdrop aboveNeck={pathname === '/' || /^\/stages\/\d/.test(pathname)} />
      <a
        href="#main"
        className="fixed top-2 left-2 z-30 -translate-y-20 rounded-xl bg-text px-4 py-3 font-semibold text-on-text focus:translate-y-0"
      >
        Skip to content
      </a>
      <header className="flex flex-wrap items-center justify-between gap-2 px-safe py-2 md:px-8">
        <span className="flex items-center gap-2 font-heading text-base font-[850] font-stretch-[118%] md:text-xl">
          <Logo className="size-7 md:size-9" />
          {APP_NAME}
        </span>
        <MainNav />
        <InstrumentSwitch />
      </header>
      <main
        ref={main}
        id="main"
        tabIndex={-1}
        className="flex grow flex-col px-safe pt-3 pb-[calc(6rem+env(safe-area-inset-bottom))] outline-none md:p-8"
      >
        <UpdateNotice />
        <div key={pathname} className="flex grow animate-page-enter flex-col">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
