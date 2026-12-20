import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { LearningPath } from '../../../content/schema.ts';
import { setPageTitle } from '../../app/name.ts';
import { Backdrop } from '../../app/components/Backdrop.tsx';
import { useProgress } from '../../storage/progress.ts';
import { placeOf, type Stage } from '../path/steps.ts';
import { Frame, primaryButton, secondaryButton } from './Frame.tsx';
import { useFinish } from './useFinish.ts';

interface Props {
  id: string;
  path: LearningPath;
  stage: Stage;
}

/** "Ready to move on" statements, ticked by the student after trying them. */
export function StageCheck({ id, path, stage }: Props) {
  const [ticked, setTicked] = useState<string[]>([]);
  const { done } = useProgress();
  const back = placeOf(path, id, done);
  const finish = useFinish(path, id);

  useEffect(() => {
    setPageTitle(`Stage ${stage.stage} check`);
  }, [stage]);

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
            onClick={() => void finish()}
          >
            I am ready
          </button>
        </>
      }
    >
      <Backdrop />
      <div className="column animate-page-enter space-y-5">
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
