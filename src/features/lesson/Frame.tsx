import type { ReactNode } from 'react';
import { Link } from 'react-router';

interface Props {
  stage: number;
  title: string;
  /** Steps finished and in total, for the bar at the top. */
  progress?: { at: number; of: number };
  /** Buttons that stay at the bottom of the screen. */
  footer?: ReactNode;
  closeTo?: string;
  closeLabel?: string;
  children: ReactNode;
}

/** A screen with nothing on it but the lesson or song. */
export function Frame({
  stage,
  title,
  progress,
  footer,
  closeTo = '/path',
  closeLabel = 'Close and go to the path',
  children,
}: Props) {
  return (
    <div
      className={`stage-${stage} flex min-h-dvh flex-col ${footer ? '[--footer:4.5rem] short:[--footer:0rem]' : '[--footer:0rem]'}`}
    >
      <header className="bg-accent px-safe pt-2 pb-3 text-on-accent">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <Link
            to={closeTo}
            aria-label={closeLabel}
            className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline-on-accent"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </Link>
          <p className="grow truncate font-heading text-lg font-bold">{title}</p>
          {progress && (
            <p className="shrink-0 font-semibold">
              <span className="sr-only">Step </span>
              {progress.at + 1} of {progress.of}
            </p>
          )}
        </div>
        {progress && (
          <div aria-hidden="true" className="mx-auto mt-1 flex max-w-2xl gap-1.5">
            {Array.from({ length: progress.of }, (_, i) => (
              <span key={i} className="h-2 grow overflow-hidden rounded-full bg-on-accent/30">
                <span
                  className={`block h-full origin-left rounded-full bg-on-accent transition-transform duration-(--duration-page) ${
                    i <= progress.at ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </span>
            ))}
          </div>
        )}
      </header>
      <main className="mx-auto w-full max-w-2xl grow px-safe pt-5 pb-6 short:max-w-4xl">{children}</main>
      {footer && (
        <footer className="sticky bottom-0 border-t border-muted/40 bg-surface px-safe pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] short:static">
          <div className="mx-auto flex max-w-2xl gap-3">{footer}</div>
        </footer>
      )}
    </div>
  );
}

export const primaryButton =
  'flex min-h-12 grow items-center justify-center rounded-full bg-accent px-6 text-lg font-bold text-on-accent';
export const secondaryButton =
  'flex min-h-12 items-center justify-center rounded-full border-2 border-muted px-6 text-lg font-bold disabled:opacity-40';
