import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import type { Lesson, LessonStep } from '../../../content/schema.ts';
import { Icon } from '../../app/components/icons.tsx';
import { setPageTitle } from '../../app/name.ts';
import { NotFoundPage } from '../../app/pages/NotFoundPage.tsx';
import { lessons } from '../../generated/lessons.ts';
import { completeSoon, loadProgress, useProgress } from '../../storage/progress.ts';
import { pathFor, placeOf, stepAfter } from '../path/steps.ts';
import { Done } from './Done.tsx';
import { Frame, primaryButton, secondaryButton } from './Frame.tsx';
import { StageCheck } from './StageCheck.tsx';
import { StepVisual } from './StepVisual.tsx';

const phases: Record<LessonStep['phase'], string> = {
  see: 'See it',
  hear: 'Hear it',
  slow: 'Try it slowly',
  'in-time': 'Play it in time',
};

function LessonSteps({ lesson }: { lesson: Lesson }) {
  const [index, setIndex] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const { done } = useProgress();
  const path = pathFor(lesson.instrument);
  const back = placeOf(path, lesson.id, done);
  const moved = useRef(false);

  useEffect(() => {
    setPageTitle(lesson.title);
    void loadProgress(); // So that saving at the end is quick.
  }, [lesson]);

  // After Next or Back, start reading at the new step.
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [index]);

  const go = (to: number) => {
    moved.current = true;
    setIndex(to);
  };

  // Saves first, so closing the page straight after "Lesson done!" loses nothing.
  const finish = async () => {
    await completeSoon(lesson.id);
    go(lesson.steps.length);
  };

  const step = lesson.steps[index];
  if (!step) {
    return (
      <Done
        title="Lesson done!"
        text={`You finished “${lesson.title}”.`}
        next={stepAfter(path, lesson.id)}
        back={back}
      />
    );
  }

  const last = index === lesson.steps.length - 1;
  return (
    <Frame
      title={lesson.title}
      closeTo={back}
      progress={{ at: index, of: lesson.steps.length }}
      footer={
        <>
          <button type="button" className={secondaryButton} disabled={index === 0} onClick={() => go(index - 1)}>
            <Icon name="back" />
            Back
          </button>
          <button type="button" className={primaryButton} onClick={() => (last ? void finish() : go(index + 1))}>
            {last ? 'Finish' : 'Next'}
            <Icon name={last ? 'star' : 'next'} />
          </button>
        </>
      }
    >
      <div key={index} className="animate-page-enter space-y-4">
        <p className="inline-block rounded-lg bg-text px-3 py-1 text-[0.9375rem] font-bold text-on-text">
          {phases[step.phase]}
        </p>
        <h1 ref={heading} tabIndex={-1} className="outline-none">
          {step.title}
        </h1>
        <p className="text-lg">{step.text}</p>
        <StepVisual show={step.show} instrument={lesson.instrument} />
        {step.tip && (
          <p className="card p-3">
            <strong>Tip: </strong>
            {step.tip}
          </p>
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
