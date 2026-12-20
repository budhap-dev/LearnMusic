import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import type { Lesson } from '../../../content/schema.ts';
import { Icon } from '../../app/components/icons.tsx';
import { setPageTitle } from '../../app/name.ts';
import { NotFoundPage } from '../../app/pages/NotFoundPage.tsx';
import { ChordName, widthOf } from '../../diagrams/ChordName.tsx';
import { lessons } from '../../generated/lessons.ts';
import { loadProgress, useProgress } from '../../storage/progress.ts';
import { pathFor, placeOf } from '../path/steps.ts';
import { Frame, primaryButton, secondaryButton } from './Frame.tsx';
import { nextLabel } from './phases.ts';
import { PhaseButtons } from './PhaseButtons.tsx';
import { StageCheck } from './StageCheck.tsx';
import { StepVisual } from './StepVisual.tsx';
import { useFinish } from './useFinish.ts';

function LessonSteps({ lesson }: { lesson: Lesson }) {
  const [index, setIndex] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const { done } = useProgress();
  const path = pathFor(lesson.instrument);
  const back = placeOf(path, lesson.id, done);
  const finish = useFinish(path, lesson.id);
  const moved = useRef(false);

  useEffect(() => {
    setPageTitle(lesson.title);
    void loadProgress(); // So that saving at the end is quick.
  }, [lesson]);

  // After Next, Back or a phase button, start reading at the new step.
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [index]);

  const go = (to: number) => {
    moved.current = true;
    setIndex(to);
  };

  const step = lesson.steps[index]!;
  const last = index === lesson.steps.length - 1;
  return (
    <Frame
      title={lesson.title}
      closeTo={back}
      nav={<PhaseButtons steps={lesson.steps} index={index} onChoose={go} />}
      footer={
        <>
          <button type="button" className={secondaryButton} disabled={index === 0} onClick={() => go(index - 1)}>
            Back
          </button>
          <button type="button" className={primaryButton} onClick={() => (last ? void finish() : go(index + 1))}>
            {nextLabel(lesson.steps, index)}
            {last && <Icon name="star" />}
          </button>
        </>
      }
    >
      <div key={index} className={`step animate-page-enter ${step.tip ? 'step-tip' : ''}`}>
        <div className="column flex items-start gap-4 short:flex-col short:gap-3">
          {step.show.type === 'chord' && (
            <p
              style={widthOf(step.show.chord)}
              className="w-28 shrink-0 pt-1 text-[min(6.25rem,7rem/var(--w))] leading-[0.85] short:w-auto short:text-[min(4rem,5rem/var(--w))]"
            >
              <ChordName>{step.show.chord}</ChordName>
            </p>
          )}
          <div className="min-w-0 space-y-1.5">
            <h1 ref={heading} tabIndex={-1} className="text-[1.625rem] outline-none md:text-4xl short:text-xl">
              {step.title}
            </h1>
            <p className="text-lg leading-snug short:text-base">{step.text}</p>
          </div>
        </div>
        <div className="step-picture min-w-0">
          <StepVisual show={step.show} instrument={lesson.instrument} />
        </div>
        {step.tip && (
          <div className="column">
            <p className="card p-3">
              <strong>Tip: </strong>
              {step.tip}
            </p>
          </div>
        )}
      </div>
    </Frame>
  );
}

/** Opens a lesson ("guitar-1-01") or the check at the end of a stage ("guitar-1-check"). */
export function LessonPage() {
  const { id = '' } = useParams();
  const lesson = lessons.find((item) => item.id === id);
  if (lesson) return <LessonSteps key={id} lesson={lesson} />;

  const check = /^(guitar|piano)-([1-5])-check$/.exec(id);
  const path = check && pathFor(check[1] as 'guitar' | 'piano');
  const stage = path?.stages[Number(check?.[2]) - 1];
  if (path && stage && stage.lessons.length > 0) {
    return <StageCheck key={id} id={id} path={path} stage={stage} />;
  }

  return (
    <main className="p-4">
      <NotFoundPage />
    </main>
  );
}
