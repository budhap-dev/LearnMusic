import type { Ref } from 'react';
import { Link } from 'react-router';
import type { Ending } from './steps.ts';

interface Props {
  end: Ending;
  /** For the button, which takes the focus when the student comes back from the check. */
  button?: Ref<HTMLAnchorElement>;
  /** A lesson is open too, and its button matters more. */
  quiet?: boolean;
  className?: string;
}

/** What comes after a finished stage. */
export function StageEnd({ end, button, quiet = false, className = '' }: Props) {
  return (
    <div className={`flex flex-col items-start gap-3 ${className}`}>
      <h2 className="lg:text-4xl">{end.title}</h2>
      <p className="leading-snug lg:text-xl">{end.text}</p>
      <Link ref={button} to={end.to} className={`btn scroll-mt-4 scroll-mb-28 ${quiet ? 'btn-quiet' : 'btn-primary'}`}>
        {end.action}
      </Link>
    </div>
  );
}
