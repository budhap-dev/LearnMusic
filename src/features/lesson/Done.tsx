import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../app/components/icons.tsx';
import { lessonCards } from '../../generated/paths.ts';
import { linkTo } from '../path/steps.ts';

interface Props {
  title: string;
  text: string;
  /** The next lesson or stage check. */
  next?: string;
  /** The stage to go back to. Without it, the one the student is in. */
  back?: string;
}

/** The end of a lesson or a stage, and where to go next. */
export function Done({ title, text, next, back = '/' }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const nextTitle = next && (lessonCards[next]?.title ?? 'Check that you are ready to move on');

  return (
    <main className="flex min-h-dvh flex-col">
      <div className="mx-auto flex w-full max-w-md grow flex-col justify-center gap-4 px-6 py-10">
        <span className="decor grid size-24 animate-pop place-items-center rounded-full bg-text text-on-text">
          <Icon name="check" className="size-16" />
        </span>
        <h1 ref={heading} tabIndex={-1} className="outline-none">
          {title}
        </h1>
        <p className="text-xl">{text}</p>
        <Link
          to={next ? linkTo(next) : '/songs'}
          className="btn btn-primary mt-2 min-h-15 py-2"
        >
          {next ? `Next: ${nextTitle}` : 'Choose a song'}
          <Icon name="next" />
        </Link>
        <Link
          to={back}
          className="flex min-h-12 items-center justify-center text-lg font-bold underline"
        >
          Back to Learn
        </Link>
      </div>
    </main>
  );
}
