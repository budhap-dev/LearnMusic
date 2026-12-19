import { Link } from 'react-router';
import { Icon } from '../../app/components/icons.tsx';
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
      <section className="hero hero-card relative overflow-hidden">
        <div className="space-y-4 px-4 pt-8 short:pt-4 sm:px-5 pb-6 md:px-8">
          <h1 className="text-5xl leading-none md:text-6xl">Learn {instrument}</h1>
          <p className="max-w-sm text-xl">Short lessons. Clear pictures. See what to play, hear it, then play along.</p>
          <div className="min-h-16">
            {ready &&
              (next ? (
                <Link
                  to={linkTo(next)}
                  className="btn btn-invert min-h-16 gap-3 py-2 text-left focus-visible:outline-current"
                >
                  <Icon name="play" className="size-7" />
                  <span>
                    <span className="block text-xl leading-tight">{started ? 'Carry on' : 'Start lesson 1'}</span>{' '}
                    <span className="block text-base leading-tight font-semibold">
                      {lessonTitles[next] ?? 'Check that you are ready to move on'}
                    </span>
                  </span>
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
                  className={`lift flex min-h-18 items-center gap-4 px-4 py-3 ${open ? 'tile' : 'tile-off'}`}
                >
                  <span className="tile-mark grid size-12 shrink-0 place-items-center font-heading text-4xl font-bold">
                    {stage.stage}
                  </span>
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
