import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { lessonTitles } from '../../generated/paths.ts';
import { linkTo } from '../path/steps.ts';

interface Props {
  stage: number;
  title: string;
  text: string;
  /** The next lesson or stage check. */
  next?: string;
}

const bars = [38, 64, 92, 70, 100, 58, 80, 46, 72];

/** A solid wall of colour, and a short flourish of equaliser bars. */
export function Done({ stage, title, text, next }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const nextTitle = next && (lessonTitles[next] ?? 'Check that you are ready to move on');

  return (
    <main className={`stage-${stage} relative flex min-h-dvh flex-col overflow-hidden bg-accent text-on-accent`}>
      <div className="relative z-10 mx-auto flex w-full max-w-md grow flex-col justify-center gap-4 px-6 pt-10 pb-64">
        <svg aria-hidden="true" viewBox="0 0 96 96" className="decor size-24 animate-pop">
          <circle cx="48" cy="48" r="46" className="fill-on-accent" />
          <path d="M28 50l14 14 27-31" fill="none" className="stroke-accent" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h1 ref={heading} tabIndex={-1} className="text-5xl outline-none">
          {title}
        </h1>
        <p className="text-xl">{text}</p>
        <Link
          to={next ? linkTo(next) : '/songs'}
          className="mt-2 flex min-h-14 items-center justify-center rounded-full bg-on-accent px-6 py-2 text-center text-lg font-bold text-accent focus-visible:outline-on-accent"
        >
          {next ? `Next: ${nextTitle}` : 'Choose a song'}
        </Link>
        <Link
          to="/path"
          className="flex min-h-12 items-center justify-center text-lg font-bold underline focus-visible:outline-on-accent"
        >
          Back to the path
        </Link>
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 flex h-56 items-end gap-2 px-4">
        {bars.map((height, i) => (
          <span
            key={i}
            className="decor grow origin-bottom animate-equaliser rounded-t-xl bg-on-accent/25"
            style={{ height: `${height}%`, animationDelay: `${i * 70}ms` }}
          />
        ))}
      </div>
    </main>
  );
}
