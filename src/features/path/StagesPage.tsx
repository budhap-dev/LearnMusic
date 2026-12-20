import { useRef } from 'react';
import { Link } from 'react-router';
import { Page } from '../../app/components/Page.tsx';
import { useMedia } from '../../app/useMedia.ts';
import { lessonCards } from '../../generated/paths.ts';
import { usePreferences } from '../../storage/preferences.ts';
import { useProgress } from '../../storage/progress.ts';
import { CourseKeys, CourseNeck } from './Course.tsx';
import { currentStage, idsOf, lessonsDone, linkTo, nextStep, pathFor, statusOf } from './steps.ts';
import { useSizes } from './useSizes.ts';
import { useZoom } from './useZoom.ts';

/** The room for a stage that is not written yet, in steps on the desktop and in pixels on a phone. */
const EMPTY = { steps: 8, height: 88 };

/** The whole course on one neck, or one row of keys. */
export function StagesPage() {
  const { instrument, guitarHand } = usePreferences();
  const { ready, done } = useProgress();
  const wide = useMedia('(min-width: 64rem)');
  const tall = useMedia('(min-height: 50rem)');
  const path = pathFor(instrument);
  const { ref, sizes } = useSizes<HTMLOListElement>(wide ? 'width' : 'height', `${instrument} ${wide} ${ready}`);
  const picture = useRef<HTMLDivElement>(null);
  useZoom({ page: 'course', instrument, sideways: wide, picture, names: ref, ready: sizes.length > 0 });
  if (!ready) return null; // For a moment, until saved progress has been read.

  const next = nextStep(path, done);
  const current = currentStage(path, done);
  const counts = path.stages.map((stage) => idsOf(instrument, stage).length);
  const steps = counts.reduce((sum, count) => sum + count, 0);
  const empty = counts.filter((count) => count === 0).length;
  // On a phone of 390 by 844 px, the stages have 580 px. A long course has the narrowest frets.
  const fret = Math.min(20, Math.max(12.25, (580 - empty * EMPTY.height) / steps));

  const lessons = path.stages.reduce((sum, stage) => sum + stage.lessons.length, 0);
  const finished = path.stages.reduce((sum, stage) => sum + lessonsDone(stage, done), 0);

  const guitar = instrument === 'guitar';
  const leftHanded = guitar && guitarHand === 'left';
  const breadth = wide ? (tall ? 300 : 220) : guitar ? 132 : 152;
  const Picture = guitar ? CourseNeck : CourseKeys;

  return (
    <Page title="All stages" hideTitle className="lg:flex lg:grow lg:flex-col">
      <header className="pb-3 lg:flex lg:grow lg:items-end lg:justify-between lg:gap-8 lg:px-2 lg:pb-8">
        <div className="lg:space-y-3">
          <h1 className="lg:text-[clamp(3.5rem,6.2vw,5.625rem)] lg:leading-none">All stages</h1>
          <p className="flex flex-wrap justify-between gap-x-4 lg:text-xl">
            <span>
              {finished} of {lessons} lessons done.{wide && ` Each one adds a note to the ${guitar ? 'neck' : 'keys'}.`}
            </span>
            {!wide && (
              <Link to="/" className="-my-3 shrink-0 py-3 font-semibold underline decoration-1 underline-offset-4">
                My place
              </Link>
            )}
          </p>
        </div>
        {wide && next && (
          <Link to={linkTo(next)} className="btn btn-primary shrink-0">
            {next === path.stages[0]?.lessons[0] ? 'Start' : 'Carry on'}: {lessonCards[next]?.title ?? 'Ready to move on?'}
          </Link>
        )}
      </header>

      <div className={`relative ${wide ? '-mx-8 -mb-8' : ''}`}>
        <div
          ref={picture}
          data-picture
          className={wide ? 'absolute inset-x-0 top-0' : `absolute top-0 ${guitar ? 'left-0' : '-left-4'}`}
          style={wide ? { height: breadth } : { width: guitar ? breadth : breadth + 17 }}
        >
          <Picture
            stages={path.stages.map((stage) => idsOf(instrument, stage))}
            done={done}
            next={next}
            sizes={sizes}
            sideways={wide}
            breadth={breadth}
            leftHanded={leftHanded}
          />
        </div>
        <ol
          ref={ref}
          className={`relative ${
            wide ? `flex ${leftHanded ? 'flex-row-reverse pe-10' : guitar ? 'ps-10' : ''}` : guitar ? 'pt-2.5' : ''
          }`}
        >
          {path.stages.map((stage, i) => {
            const count = counts[i]!;
            return (
              <li
                key={stage.stage}
                className={`flex ${wide ? 'min-w-0 basis-0' : ''}`}
                style={wide ? { flexGrow: count || EMPTY.steps } : { minHeight: count * fret || EMPTY.height }}
              >
                <Link
                  to={`/stages/${stage.stage}`}
                  className={`group flex w-full -outline-offset-3 ${wide ? 'px-1 pb-4' : guitar ? 'py-0.5 pl-36' : 'py-0.5 pl-[9.875rem]'}`}
                  style={wide ? { paddingTop: breadth + (guitar ? 12 : 26) } : undefined}
                  aria-current={stage === current || undefined}
                >
                  <span
                    className={`flex w-full flex-col justify-center gap-0.5 rounded-xl px-3 leading-[1.15] group-aria-[current=true]:bg-text group-aria-[current=true]:text-on-text ${
                      wide ? 'justify-start py-3' : '-mr-2'
                    }`}
                  >
                    <span className="font-heading text-xl leading-[1.1] font-[850] font-stretch-[80%] lg:font-stretch-[88%]">
                      {stage.stage} {stage.title}
                    </span>
                    <span>{stage.goal}</span>
                    <span className="font-semibold">{statusOf(instrument, stage, done)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </Page>
  );
}
