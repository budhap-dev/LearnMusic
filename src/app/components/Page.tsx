import { useEffect, type ReactNode } from 'react';

interface Props {
  title: string;
  /** For pages that show the title in their own way. */
  hideTitle?: boolean;
  className?: string;
  children: ReactNode;
}

export function Page({ title, hideTitle = false, className = 'max-w-2xl space-y-6', children }: Props) {
  useEffect(() => {
    document.title = `${title} | LearnMusic`;
  }, [title]);

  return (
    <div className={className}>
      {!hideTitle && <h1 className="text-4xl">{title}</h1>}
      {children}
    </div>
  );
}
