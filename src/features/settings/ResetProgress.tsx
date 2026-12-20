import { useRef } from 'react';
import { Icon } from '../../app/components/icons.tsx';
import { resetProgress, useProgress } from '../../storage/progress.ts';

const list = new Intl.ListFormat('en-GB');
const count = (number: number, what: string) => (number === 0 ? [] : [`${number} ${what}${number === 1 ? '' : 's'}`]);

/** What would go, such as "9 guitar lessons, 3 piano lessons and 1 stage check". */
function inWords(ids: string[]): string {
  const checks = ids.filter((id) => id.endsWith('-check'));
  const lessons = ids.filter((id) => !id.endsWith('-check'));
  const guitar = lessons.filter((id) => id.startsWith('guitar'));
  return list.format([
    ...count(guitar.length, 'guitar lesson'),
    ...count(lessons.length - guitar.length, 'piano lesson'),
    ...count(checks.length, 'stage check'),
  ]);
}

/** Removes everything the student has finished, after asking. */
export function ResetProgress({ onReset }: { onReset: (worked: boolean) => void }) {
  const { done } = useProgress();
  const panel = useRef<HTMLDialogElement>(null);
  const close = () => panel.current?.close();

  const reset = async () => {
    const worked = await resetProgress();
    close();
    onReset(worked);
  };

  return (
    <>
      <button
        type="button"
        className="btn btn-quiet px-5 text-base"
        disabled={done.size === 0}
        onClick={() => panel.current?.showModal()}
      >
        <Icon name="again" />
        Reset progress
      </button>
      <dialog
        ref={panel}
        aria-labelledby="reset-title"
        aria-describedby="reset-text"
        // A press outside the panel lands on the dialog itself.
        onClick={(event) => event.target === event.currentTarget && close()}
        className="paint m-auto w-[calc(100%-2rem)] max-w-md rounded-xl p-0 text-text backdrop:bg-lane/60"
      >
        <div className="space-y-4 p-5">
          <h2 id="reset-title">Reset your progress?</h2>
          <div id="reset-text" className="space-y-2">
            <p>This removes {inWords([...done.keys()])} from this device. It cannot be undone.</p>
            <p>To keep a copy, save your progress to a file first. Your themes and other settings stay.</p>
          </div>
          {/* The safe choice comes first, so it has the focus when the panel opens. */}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary grow" onClick={close}>
              Keep my progress
            </button>
            <button type="button" className="btn btn-quiet grow" onClick={() => void reset()}>
              Reset
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
