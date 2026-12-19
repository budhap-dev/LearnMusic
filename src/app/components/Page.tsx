import { useEffect, type ReactNode } from 'react';
import { setPageTitle } from '../name.ts';
import { Motif } from './Motif.tsx';

interface Props {
  title: string;
  /** For pages that show the title in their own way. */
  hideTitle?: boolean;
  className?: string;
  children: ReactNode;
}

export function Page({ title, hideTitle = false, className = 'max-w-2xl space-y-6', children }: Props) {
  useEffect(() => {
    setPageTitle(title);
  }, [title]);

  return (
    <div className={className}>
      {!hideTitle && (
        <div className="flex items-center gap-3">
          <Motif className="decor size-10 shrink-0 animate-pop text-accent" />
          <h1 className="text-4xl">{title}</h1>
        </div>
      )}
      {children}
    </div>
  );
}
