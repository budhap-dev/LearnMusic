import type { LessonStep } from '../../../content/schema.ts';
import { phaseGroups, phaseNames } from './phases.ts';

interface Props {
  steps: readonly LessonStep[];
  /** The step on the screen, counted from 0. */
  index: number;
  onChoose: (index: number) => void;
}

/** The phases of a lesson as buttons. A phase with several steps has a dot for each one. */
export function PhaseButtons({ steps, index, onChoose }: Props) {
  return (
    <nav aria-label="Steps of this lesson">
      <ol className="flex gap-1">
        {phaseGroups(steps).map(({ phase, from, count }) => {
          const now = index >= from && index < from + count;
          return (
            <li key={from} className="grow basis-0">
              <button
                type="button"
                aria-current={now ? 'step' : undefined}
                onClick={() => onChoose(from)}
                className={`flex min-h-12 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg px-0.5 text-[0.9375rem] leading-tight font-bold whitespace-nowrap short:min-h-11 short:px-3 ${
                  now ? 'bg-text text-on-text' : 'bg-tint'
                }`}
              >
                {phaseNames[phase]}
                {count > 1 && (
                  <>
                    <span className="sr-only">{now ? `, step ${index - from + 1} of ${count}` : `, ${count} steps`}</span>
                    <span aria-hidden="true" className="flex gap-1">
                      {Array.from({ length: count }, (_, i) => (
                        <span
                          key={i}
                          className={`size-2 rounded-full border-[1.5px] border-current ${
                            index >= from + i ? 'bg-current' : ''
                          }`}
                        />
                      ))}
                    </span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
