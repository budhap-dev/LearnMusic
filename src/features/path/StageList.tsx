import { Link } from 'react-router';
import type { LearningPath } from '../../../content/schema.ts';
import { statusOf, type Done } from './steps.ts';

interface Props {
  path: LearningPath;
  done: Done;
  /** The stage the student is in, or is looking at. */
  current: number;
}

/** The five stages, and how far the student is in each. */
export function StageList({ path, done, current }: Props) {
  return (
    <ol>
      {path.stages.map((stage) => (
        <li key={stage.stage}>
          <Link
            to={`/stages/${stage.stage}`}
            aria-current={stage.stage === current || undefined}
            className="lift flex min-h-12 items-center gap-4 rounded-xl px-4 text-lg font-semibold aria-[current=true]:bg-text aria-[current=true]:text-on-text"
          >
            <span className="w-7 font-heading text-xl font-[850] font-stretch-[130%]">{stage.stage}</span>
            <span className="grow">{stage.title}</span>
            <span className="shrink-0 text-base">{statusOf(path.instrument, stage, done)}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
