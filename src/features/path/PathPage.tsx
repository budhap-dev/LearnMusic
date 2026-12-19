import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { Page } from '../../app/components/Page.tsx';
import { lessonTitles } from '../../generated/paths.ts';
import { usePreferences } from '../../storage/preferences.ts';
import { useProgress } from '../../storage/progress.ts';
import { StageStaff } from './StageStaff.tsx';
import { checkId, lessonsDone, linkTo, nextStep, pathFor } from './steps.ts';

type Status = 'done' | 'next' | 'later';

/** Done, next and later differ by shape and words as well as colour. */
function Marker({ status, label }: { status: Status; label: string }) {
  const shape = {
    done: 'bg-accent text-on-accent',
    next: 'decor animate-pop bg-surface text-text ring-4 ring-accent scale-110',
    later: 'border-3 border-muted bg-surface text-text',
  }[status];
  return (
    <span aria-hidden="true" className={`relative z-10 grid size-12 shrink-0 place-items-center rounded-full text-xl font-bold ${shape}`}>
      {status === 'done' ? (
        <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 13l5 5 9-11" />
        </svg>
      ) : (
        label
      )}
    </span>
  );
}

function Row({ id, status, label, title }: { id: string; status: Status; label: string; title: string }) {
  return (
    <li className="relative not-last:before:absolute not-last:before:top-8 not-last:before:-bottom-6 not-last:before:left-[calc(1.5rem-2px)] not-last:before:w-1 not-last:before:bg-accent/40">
      <Link to={linkTo(id)} className="group flex min-h-16 items-center gap-4 rounded-2xl py-1">
        <Marker status={status} label={label} />
        <span
          className={`flex min-h-14 grow items-center justify-between gap-3 rounded-2xl px-4 py-2 ${
            status === 'next' ? 'bg-accent font-bold text-on-accent' : 'bg-surface font-semibold'
          }`}
        >
          <span className="text-lg leading-snug">{title}</span>
          <span className="shrink-0 text-base">
            {status === 'done' ? 'Done' : status === 'next' ? 'Start' : ''}
          </span>
        </span>
      </Link>
    </li>
  );
}

export function PathPage() {
  const { instrument } = usePreferences();
  const { done } = useProgress();
  const { hash } = useLocation();
  const path = pathFor(instrument);
  const next = nextStep(path, done);
  const statusOf = (id: string): Status => (done.has(id) ? 'done' : id === next ? 'next' : 'later');

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <Page title={`Your ${instrument} path`}>
      {path.stages.map((stage) => {
        const open = stage.lessons.length > 0;
        return (
          <section
            key={stage.stage}
            id={`stage-${stage.stage}`}
            aria-labelledby={`stage-${stage.stage}-title`}
            className={`stage-${stage.stage} scroll-mt-4 space-y-4`}
          >
            {open ? (
              <>
                <header className="rounded-3xl bg-accent p-5 text-on-accent">
                  <p className="font-semibold">Stage {stage.stage}</p>
                  <h2 id={`stage-${stage.stage}-title`} className="text-3xl">
                    {stage.title}
                  </h2>
                  <StageStaff total={stage.lessons.length} done={lessonsDone(stage, done)} />
                </header>
                <ol className="space-y-2">
                  {stage.lessons.map((id, i) => (
                    <Row key={id} id={id} status={statusOf(id)} label={String(i + 1)} title={lessonTitles[id]!} />
                  ))}
                  <Row
                    id={checkId(instrument, stage.stage)}
                    status={statusOf(checkId(instrument, stage.stage))}
                    label="★"
                    title="Ready to move on?"
                  />
                </ol>
              </>
            ) : (
              <div className="rounded-3xl border-3 border-accent bg-surface p-5">
                <p className="font-semibold">Stage {stage.stage}, coming later</p>
                <h2 id={`stage-${stage.stage}-title`} className="text-2xl">
                  {stage.title}
                </h2>
                <p className="mt-1 text-muted">Goal: “{stage.check[0]}”</p>
              </div>
            )}
          </section>
        );
      })}
    </Page>
  );
}
