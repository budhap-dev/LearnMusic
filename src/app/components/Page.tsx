import { useEffect, type ReactNode } from 'react';

interface Props {
  title: string;
  children: ReactNode;
}

export function Page({ title, children }: Props) {
  useEffect(() => {
    document.title = `${title} | LearnMusic`;
  }, [title]);

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-3xl">{title}</h1>
      {children}
    </div>
  );
}
