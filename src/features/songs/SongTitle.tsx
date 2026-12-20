import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../app/components/icons.tsx';

/** The close button, the title and one line about the song. */
export const SongTitle = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="flex min-w-0 items-center gap-2 short:grow">
    <Link
      to="/songs"
      aria-label="Close and go to songs"
      className="-ml-2 grid size-11 shrink-0 place-items-center rounded-xl"
    >
      <Icon name="close" className="size-7" />
    </Link>
    <div className="min-w-0">
      <h1 className="truncate text-xl leading-snug short:text-sm">{title}</h1>
      <p className="truncate text-sm font-semibold short:text-xs">{children}</p>
    </div>
  </div>
);
