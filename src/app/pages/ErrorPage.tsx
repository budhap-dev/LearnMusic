import { useEffect } from 'react';
import { setPageTitle } from '../name.ts';
import { Backdrop } from '../components/Backdrop.tsx';
import { Icon } from '../components/icons.tsx';

/** Shown when a page cannot be loaded or drawn, in place of a blank screen. */
export function ErrorPage() {
  useEffect(() => {
    setPageTitle('Something went wrong');
  }, []);
  return (
    <main className="mx-auto max-w-2xl space-y-4 px-safe py-10">
      <Backdrop />
      <h1>Something went wrong</h1>
      <p className="text-lg">
        This page could not be opened. Check your connection, then try again. Your progress is safe on this device.
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => window.location.reload()} className="btn btn-primary">
          <Icon name="again" />
          Try again
        </button>
        <a href="/" className="btn btn-quiet">
          Go to the home page
        </a>
      </div>
    </main>
  );
}
