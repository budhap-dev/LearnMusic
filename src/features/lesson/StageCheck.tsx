import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { LearningPath } from '../../../content/schema.ts';
import { setPageTitle } from '../../app/name.ts';
import { Backdrop } from '../../app/components/Backdrop.tsx';
import { completeSoon, useProgress } from '../../storage/progress.ts';
import { placeOf, stepAfter, type Stage } from '../path/steps.ts';
import { Done } from './Done.tsx';
import { Frame, primaryButton, secondaryButton } from './Frame.tsx';

interface Props {
  id: string;
  path: LearningPath;
  stage: Stage;
}

/** "Ready to move on" statements, ticked by the student after trying them. */
export function StageCheck({ id, path, stage }: Props) {
  const [ticked, setTicked] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const { done } = useProgress();
  const next = stepAfter(path, id);
  const back = placeOf(path, id, done);

  useEffect(() => {
    setPageTitle(`Stage ${stage.stage} check`);
  }, [stage]);

  if (finished) {
    return (
      <Done
        title={`Stage ${stage.stage} done!`}
        text={
          next
            ? `“${stage.title}” is finished. The next stage is ready for you.`
            : stage.stage === 5
              ? 'You have finished the whole path. Choose a song you love, learn it well, and add it to your set.'
              : `“${stage.title}” is finished. We are still writing the next stage, so keep these lessons fresh.`
        }
        next={next}
      />
    );
  }

  return (
    <Frame
      title={`Stage ${stage.stage} check`}
      closeTo={back}
      footer={
        <>
          <Link to={back} className={secondaryButton}>
            Practise more
          </Link>
          <button
            type="button"
            className={primaryButton}
            disabled={ticked.length < stage.check.length}
            onClick={() => {
              void completeSoon(id).then(() => setFinished(true));
            }}
          >
            I am ready
          </button>
        </>
      }
    >
      <Backdrop />
      <div className="animate-page-enter space-y-5">
        <h1 className="text-3xl">Ready to move on?</h1>
        <p className="text-lg">Try each of these on your {path.instrument}. Tick it when you can do it.</p>
        <ul className="space-y-3">
          {stage.check.map((statement) => (
            <li key={statement}>
              <label className="flex min-h-16 cursor-pointer items-center card gap-4 p-4 text-lg font-semibold">
                <input
                  type="checkbox"
                  checked={ticked.includes(statement)}
                  onChange={(event) =>
                    setTicked(
                      event.target.checked
                        ? [...ticked, statement]
                        : ticked.filter((item) => item !== statement),
                    )
                  }
                  className="size-7 shrink-0 accent-(--text)"
                />
                {statement}
              </label>
            </li>
          ))}
        </ul>
        <p className="text-muted">
          Not yet? Nothing is locked. You can repeat any lesson, or look ahead, whenever you like.
        </p>
      </div>
    </Frame>
  );
}
