import { Link } from 'react-router';
import { Page } from '../../app/components/Page.tsx';
import { lessonTitles } from '../../generated/paths.ts';
import { usePreferences } from '../../storage/preferences.ts';
import { useProgress } from '../../storage/progress.ts';
import { lessonsDone, linkTo, nextStep, pathFor } from '../path/steps.ts';
import { HeroArt } from './HeroArt.tsx';

export function HomePage() {
  const { instrument } = usePreferences();
  const { ready, done } = useProgress();
  const path = pathFor(instrument);
  const next = nextStep(path, done);
  const started = path.stages.some((stage) => lessonsDone(stage, done) > 0);

  return (
    <Page title={`Learn ${instrument}`} hideTitle
      className="max-w-2xl space-y-6 xl:grid xl:max-w-6xl xl:grid-cols-[3fr_2fr] xl:items-start xl:gap-10 xl:space-y-0"
    >
      <section className="-mx-4 -mt-6 overflow-hidden bg-accent text-on-accent sm:mx-0 sm:mt-0 sm:rounded-3xl">
        <div className="space-y-4 px-5 pt-8 pb-6 md:px-8">
          <h1 className="text-5xl leading-none md:text-6xl">Learn {instrument}</h1>
          <p className="max-w-sm text-xl">Short lessons. Clear pictures. See what to play, hear it, then play along.</p>
          <div className="min-h-16">
            {ready &&
              (next ? (
                <Link
                  to={linkTo(next)}
                  className="decor inline-flex min-h-16 animate-pop flex-col justify-center rounded-2xl bg-on-accent px-6 py-2 text-accent focus-visible:outline-on-accent"
                >
                  <span className="text-xl font-bold">{started ? 'Carry on' : 'Start lesson 1'}</span>
                  <span className="font-semibold">{lessonTitles[next] ?? 'Check that you are ready to move on'}</span>
                </Link>
              ) : (
                <p className="text-lg font-semibold">
                  {path.stages.every((stage) => stage.lessons.length > 0)
                    ? 'You have finished the whole path. Well played! Now choose a song to add to your set.'
                    : 'You have finished every lesson we have written so far. Well played!'}
                </p>
              ))}
          </div>
        </div>
        <HeroArt key={instrument} instrument={instrument} />
      </section>

      <section aria-labelledby="stages" className="space-y-3">
        <h2 id="stages" className="text-2xl">
          Five stages
        </h2>
        <ol className="space-y-3">
          {path.stages.map((stage, i) => {
            const open = stage.lessons.length > 0;
            const count = lessonsDone(stage, done);
            return (
              <li
                key={stage.stage}
                className={`decor animate-rise stage-${stage.stage}`}
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <Link
                  to={`/path#stage-${stage.stage}`}
                  className={`flex min-h-18 items-center gap-4 rounded-2xl px-4 py-3 ${
                    open ? 'bg-accent text-on-accent' : 'border-2 border-accent bg-surface'
                  }`}
                >
                  <span className="w-8 text-center font-heading text-4xl font-bold">{stage.stage}</span>
                  <span className="grow text-lg font-bold">{stage.title}</span>
                  <span className="shrink-0 font-semibold">
                    {open ? `${count} of ${stage.lessons.length}` : 'Coming later'}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>
    </Page>
  );
}
