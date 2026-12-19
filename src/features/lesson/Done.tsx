import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../app/components/icons.tsx';
import { Scene } from '../../app/components/Scene.tsx';
import { lessonTitles } from '../../generated/paths.ts';
import { linkTo } from '../path/steps.ts';

interface Props {
  stage: number;
  title: string;
  text: string;
  /** The next lesson or stage check. */
  next?: string;
}

/** A wall of colour, and the theme's picture playing once. */
export function Done({ stage, title, text, next }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const nextTitle = next && (lessonTitles[next] ?? 'Check that you are ready to move on');

  return (
    <main className={`stage-${stage} relative flex min-h-dvh flex-col overflow-hidden hero`}>
      <div className="relative z-10 mx-auto flex w-full max-w-md grow flex-col justify-center gap-4 px-6 pt-10 pb-64">
        <span className="btn-invert mark decor grid size-24 animate-pop place-items-center">
          <Icon name="check" className="size-16" />
        </span>
        <h1 ref={heading} tabIndex={-1} className="text-5xl outline-none">
          {title}
        </h1>
        <p className="text-xl">{text}</p>
        <Link
          to={next ? linkTo(next) : '/songs'}
          className="btn btn-invert mt-2 min-h-14 py-2 focus-visible:outline-current"
        >
          {next ? `Next: ${nextTitle}` : 'Choose a song'}
          <Icon name="next" />
        </Link>
        <Link
          to="/path"
          className="flex min-h-12 items-center justify-center text-lg font-bold underline focus-visible:outline-current"
        >
          Back to the path
        </Link>
      </div>
      <Scene className="absolute inset-x-0 bottom-0 h-60 w-full" />
    </main>
  );
}
