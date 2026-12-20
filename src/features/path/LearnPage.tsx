import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import type { LearningPath } from '../../../content/schema.ts';
import { Icon } from '../../app/components/icons.tsx';
import { MOVES, themeMoves } from '../../app/components/themeMoves.tsx';
import { Page } from '../../app/components/Page.tsx';
import { NotFoundPage } from '../../app/pages/NotFoundPage.tsx';
import { useMedia } from '../../app/useMedia.ts';
import { useMoment } from '../../app/useMoment.ts';
import type { Moves } from '../../diagrams/Neck.tsx';
import { ChordName } from '../../diagrams/ChordName.tsx';
import { paletteOf, usePreferences } from '../../storage/preferences.ts';
import { useProgress } from '../../storage/progress.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';
import { StageEnd } from './StageEnd.tsx';
import { StageList } from './StageList.tsx';
import { StageKeys, StageNeck } from './StageNeck.tsx';
import { capital, checkId, currentStage, ending, inWords, isFinished, lessonsDone, linkTo, nextStep, pathFor, stepsIn, type Done, type Stage, type Step } from './steps.ts';
import { useLanding } from './useLanding.ts';
import { useSizes } from './useSizes.ts';
import { useSlide } from './useSlide.ts';
import { useStageTune } from './useStageTune.ts';
import { useZoom } from './useZoom.ts';

/** The stage in the address, or else the one the student is in. */
export function LearnPage() {
  const { stage: number } = useParams();
  const { instrument } = usePreferences();
  const { ready, done } = useProgress();
  const path = pathFor(instrument);
  if (!ready) return null; // For a moment, until saved progress has been read.

  const stage = number ? path.stages.find((item) => String(item.stage) === number) : currentStage(path, done);
  if (!stage) return <NotFoundPage />;
  if (stage.lessons.length === 0) return <ComingLater path={path} stage={stage} />;
  return <StageView key={`${instrument} ${stage.stage}`} path={path} stage={stage} done={done} />;
}

const AllStages = () => (
  <Link to="/stages" className="-my-3 shrink-0 py-3 font-semibold underline decoration-1 underline-offset-4">
    All stages
  </Link>
);

function ComingLater({ path, stage }: { path: LearningPath; stage: Stage }) {
  return (
    <Page title={stage.title}>
      <p className="flex justify-between gap-4">
        Stage {stage.stage} of {path.stages.length}. Coming later.
        <AllStages />
      </p>
      <p className="text-lg">
        We are still writing these lessons. At the end you will be able to say: “{stage.check[0]}”
      </p>
      <Link to="/songs" className="btn btn-primary">
        Choose a song
      </Link>
    </Page>
  );
}

interface View {
  path: LearningPath;
  stage: Stage;
  done: Done;
}

/** The strings ring once in a visit, when the page first opens. */
let strummed = false;
const STRUM: Moves = { sweep: { kind: 'ring', gap: 60 } };

function StageView({ path, stage, done: saved }: View) {
  const preferences = usePreferences();
  const { instrument, guitarHand } = preferences;
  const wide = useMedia('(min-width: 64rem)');
  const tall = useMedia('(min-height: 50rem)');
  const steps = stepsIn(instrument, stage);
  const still = useReducedMotion();

  // Coming back from a lesson, its fret stays open until the note has landed.
  const { landing, moment, skip } = useLanding(steps.map(({ id }) => id));
  const landed = moment === 'after' ? undefined : landing?.finished;
  const without: Done = { has: (id) => id !== landed && saved.has(id) };
  const done = landing?.again ? saved : without;
  const next = nextStep(path, done);

  const [chosen, setChosen] = useState<string>();
  const open = steps.find(({ id }) => id === (chosen ?? landed)) ?? steps.find(({ id }) => !done.has(id));
  const end = isFinished(instrument, stage, done) ? ending(path, stage, done) : undefined;

  // Finishing a stage plays its tune, and then the theme's animation.
  const finishes = landing && isFinished(instrument, stage, saved) && (!landing.again || landing.finished === checkId(instrument, stage.stage));
  const [heard, setHeard] = useState(false);
  const [moving, startMoving] = useMoment(MOVES);
  const sounding = useStageTune(instrument, steps.length, Boolean(finishes) && moment === 'after' && !heard && !chosen, () => {
    setHeard(true);
    if (!still) startMoving();
  });
  const [strums] = useState(() => !strummed && !landing && !still);
  useEffect(() => {
    strummed = true;
  }, []);
  const [strumming, strum] = useMoment(1000);
  useEffect(() => {
    if (strums) strum();
  }, [strums, strum]);
  const decoration = moving ? themeMoves(paletteOf(preferences), instrument) : strumming ? STRUM : undefined;
  const moves = chosen ? undefined : decoration;

  const button = useRef<HTMLAnchorElement>(null);
  const back = Boolean(landing) && moment === 'after';
  useEffect(() => {
    if (!chosen && !back) return;
    button.current?.focus({ preventScroll: true });
    button.current?.scrollIntoView?.({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }, [chosen, back, still]);
  const choose = (id: string) => {
    skip();
    setChosen(id);
  };

  const guitar = instrument === 'guitar';
  const leftHanded = guitar && guitarHand === 'left';
  const { ref, sizes } = useSizes<HTMLOListElement>(wide ? 'width' : 'height', `${open?.id} ${wide}`);
  const { ref: below, sizes: rest } = useSizes<HTMLDivElement>('height', `${wide} ${Boolean(end)}`);
  const box = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  useZoom({ page: 'stage', instrument, sideways: wide, picture, names: ref, stage: stage.stage, ready: sizes.length > 0 });
  useSlide(box, `${open?.id} ${Boolean(landed)}`, sizes, still);

  // The note may land further down than the screen shows.
  useEffect(() => {
    if (landing) ref.current?.children[steps.findIndex(({ id }) => id === landing.finished)]?.scrollIntoView?.({ block: 'center' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  }, []);
  const breadth = wide ? (tall ? 300 : 220) : guitar ? 132 : 152;
  const beside = guitar ? 'pl-39' : 'pl-[10.625rem]'; // The words start after the neck or the keys.
  const Picture = guitar ? StageNeck : StageKeys;

  const verb = !open
    ? ''
    : done.has(open.id)
      ? 'Play it again'
      : open.id !== next
        ? 'Look ahead'
        : open.id === path.stages[0]?.lessons[0]
          ? 'Start'
          : 'Carry on';
  const action = open && (
    <Link ref={button} to={linkTo(open.id)} aria-label={`${verb}: ${open.title}`} className="btn btn-primary scroll-mt-4 scroll-mb-28">
      {verb}
    </Link>
  );

  // A guitar has the note on its string. On a piano, the tick beside the key drops into place.
  const lands = (id: string) => !guitar && !chosen && id === landing?.finished;

  const rows = steps.map((step) => ({
    step,
    isOpen: step.id === open?.id,
    mark: done.has(step.id) ? ('done' as const) : step.id === next && step.id !== open?.id ? ('next' as const) : undefined,
  }));

  return (
    <Page title={stage.title} hideTitle className="lg:flex lg:grow lg:flex-col">
      <header className="pb-3 lg:sr-only">
        <h1>{stage.title}</h1>
        <p className="flex flex-wrap justify-between gap-x-4">
          <span role="status">
            Stage {stage.stage} of {path.stages.length}.{' '}
            {end ? 'Done.' : `${capital(inWords(lessonsDone(stage, done)))} of ${inWords(stage.lessons.length)} done.`}
          </span>
          {!wide && <AllStages />}
        </p>
      </header>

      {wide && (
        <div className="grid grow grid-cols-[auto_1fr_23.75rem] content-center items-center gap-x-12 px-2 pb-8 xl:gap-x-24">
          <p aria-hidden="true">
            {open ? <Big text={open.chord ?? String(open.number)} /> : <Icon name="check" className="size-60" />}
          </p>
          {open ? (
            <section aria-label="Open lesson" className="max-w-sm space-y-4 justify-self-start">
              <h2 className="text-4xl">{open.title}</h2>
              <p className="text-xl">{open.summary}</p>
              {action}
            </section>
          ) : (
            end && <StageEnd end={end} button={button} className="max-w-sm justify-self-start" />
          )}
          <nav aria-label="Stages">
            <StageList path={path} done={done} current={stage.stage} />
            <p className="mt-4 px-4 text-lg">
              <AllStages />
            </p>
          </nav>
        </div>
      )}

      <div ref={box} className={`relative ${wide ? '-mx-8 -mb-8' : ''}`}>
        <div
          ref={picture}
          data-picture
          className={wide ? 'absolute inset-x-0 top-0' : `absolute top-0 ${guitar ? 'left-0' : '-left-4'}`}
          style={wide ? { height: breadth } : { width: guitar ? breadth : breadth + 17 }}
        >
          <Picture
            steps={steps}
            done={moment === 'land' ? saved : without}
            open={open?.id}
            landing={moment === 'land' ? landed : undefined}
            waiting={Boolean(landed)}
            sounding={sounding}
            moves={moves}
            sizes={sizes}
            sideways={wide}
            breadth={breadth}
            leftHanded={leftHanded}
            rest={wide ? 0 : (rest[0] ?? 53) + 96}
          />
        </div>
        <ol
          ref={ref}
          className={`relative ${
            wide ? `flex ${leftHanded ? 'flex-row-reverse pe-10' : guitar ? 'ps-10' : ''}` : guitar ? 'pt-2.5' : 'pt-0'
          }`}
        >
          {rows.map(({ step, isOpen, mark }, i) =>
            wide ? (
              <li
                key={step.id}
                data-slide={`step ${step.id} ${isOpen}`}
                data-finished={done.has(step.id) ? step.id : undefined}
                className="min-w-0 basis-0 text-center"
                style={{ flexGrow: (guitar ? 0.965 ** i : 1) * (isOpen ? 2.15 : 1) }}
              >
                <StepButton step={step} mark={mark} isOpen={isOpen} lands={lands(step.id)} onOpen={choose} style={{ paddingTop: breadth + 18 }} className="flex-col items-center gap-0.5 px-1 pb-6" />
              </li>
            ) : (
              <li key={step.id} data-slide={`step ${step.id} ${isOpen}`} data-finished={done.has(step.id) ? step.id : undefined}>
                {isOpen ? (
                  <div className={`flex min-h-49 flex-col items-start justify-center gap-3 py-2 ${beside}`}>
                    <h2 className="text-[1.5625rem] leading-[1.1] font-black font-stretch-[108%] wrap-anywhere">
                      {step.chord ? (
                        <>
                          <span className="sr-only">{step.title}</span>
                          <span aria-hidden="true">
                            <ChordName className="text-[5.25rem]">{step.chord}</ChordName>
                          </span>
                        </>
                      ) : (
                        step.title
                      )}
                    </h2>
                    <p className="leading-snug">{step.summary}</p>
                    {action}
                  </div>
                ) : (
                  <StepButton step={step} mark={mark} lands={lands(step.id)} onOpen={choose} className={`min-h-13.25 items-center justify-between gap-2 text-left ${beside}`} />
                )}
              </li>
            ),
          )}
        </ol>
        {!wide && (
          <div ref={below}>
            <div data-slide="below" className={`relative flex min-h-13.25 items-center ${beside}`}>
              {end ? (
                <StageEnd end={end} button={open ? undefined : button} quiet={Boolean(open)} className="py-5" />
              ) : (
                <NextStage path={path} stage={stage} />
              )}
            </div>
          </div>
        )}
      </div>
    </Page>
  );
}

/** The chord or the number of the open lesson, as large as the screen allows. */
function Big({ text }: { text: string }) {
  return <ChordName className={text.length > 4 ? 'text-[9rem]' : 'text-[clamp(10rem,17vw,15.3rem)]'}>{text}</ChordName>;
}

interface ButtonProps {
  step: Step;
  mark?: 'done' | 'next';
  isOpen?: boolean;
  /** Just finished, so its tick drops into place. */
  lands?: boolean;
  onOpen: (id: string) => void;
  className: string;
  style?: { paddingTop: number };
}

/** A closed fret or key. It covers its part of the picture too. */
function StepButton({ step, mark, isOpen = false, lands = false, onOpen, className, style }: ButtonProps) {
  let name: ReactNode = <span className="leading-tight wrap-anywhere">{step.title}</span>;
  if (step.chord) {
    name = (
      <>
        <span className="sr-only">{step.title}</span>
        <span aria-hidden="true">
          <ChordName list className="text-[1.6875rem]">
            {step.chord}
          </ChordName>
        </span>
      </>
    );
  }
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={() => onOpen(step.id)}
      className={`flex w-full cursor-pointer text-[1.0625rem] font-semibold -outline-offset-3 ${className}`}
      style={style}
    >
      {name}
      {mark && (
        <span className="shrink-0 text-[0.9375rem]">
          {mark === 'next' ? <span className="rounded-lg border-2 border-text px-2 py-0.5">Next</span> : <Icon name="check" className={`size-5 ${lands ? 'decor animate-land' : ''}`} />}
          {mark === 'done' && <span className="sr-only">done</span>}
        </span>
      )}
    </button>
  );
}

/** What lies past the last fret. */
function NextStage({ path, stage }: { path: LearningPath; stage: Stage }) {
  const after = path.stages[stage.stage];
  if (!after) return null;
  return (
    <Link to={`/stages/${after.stage}`} className="flex min-h-11 items-center">
      Stage {after.stage}, {after.title}
    </Link>
  );
}
