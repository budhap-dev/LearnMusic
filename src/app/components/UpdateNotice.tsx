import { APP_NAME } from '../name.ts';
import { updateNow, useOffline } from '../offline.ts';
import { Icon } from './icons.tsx';

/** Offers a new version. Shown only on the main pages, so it never interrupts a lesson or song. */
export function UpdateNotice() {
  const { update } = useOffline();
  if (!update) return null;
  return (
    <section aria-label="Update" className="card mb-6 flex max-w-2xl flex-wrap items-center justify-between gap-3 p-4">
      <p className="font-semibold">A new version of {APP_NAME} is ready.</p>
      <button type="button" onClick={updateNow} className="btn btn-primary">
        <Icon name="again" />
        Update now
      </button>
    </section>
  );
}
