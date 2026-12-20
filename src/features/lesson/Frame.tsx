import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../app/components/icons.tsx';

interface Props {
  title: string;
  /** Under the title, or beside it on a phone held sideways. */
  nav?: ReactNode;
  /** Buttons that stay at the bottom of the screen. */
  footer?: ReactNode;
  closeTo?: string;
  closeLabel?: string;
  children: ReactNode;
}

/** A screen with nothing on it but the lesson or song. */
export function Frame({
  title,
  nav,
  footer,
  closeTo = '/',
  closeLabel = 'Close and go to Learn',
  children,
}: Props) {
  return (
    <div
      className={`flex min-h-dvh flex-col ${footer ? '[--footer:5.25rem] short:[--footer:0rem]' : '[--footer:0rem]'}`}
    >
      <header className="column pt-2 pb-3 short:flex short:items-center short:gap-4">
        <div className="flex min-w-0 grow items-center gap-3">
          <Link
            to={closeTo}
            aria-label={closeLabel}
            className="-ml-2 grid size-11 shrink-0 place-items-center rounded-xl"
          >
            <Icon name="close" className="size-7" />
          </Link>
          <p className="grow truncate text-lg font-bold">{title}</p>
        </div>
        {nav && <div className="mt-2 short:mt-0 short:shrink-0">{nav}</div>}
      </header>
      <main className="w-full grow pt-3 pb-6 short:pt-1">{children}</main>
      {footer && (
        <footer className="paint sticky bottom-0 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] short:static">
          <div className="column flex gap-3">{footer}</div>
        </footer>
      )}
    </div>
  );
}

export const primaryButton = 'btn btn-primary min-h-15 grow px-4';
export const secondaryButton = 'btn btn-quiet min-h-15';
