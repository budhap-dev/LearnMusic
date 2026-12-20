import { useAsk } from '../../app/components/Ask.tsx';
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
  const { ask, question } = useAsk({
    title: 'Reset your progress?',
    no: 'Keep my progress',
    yes: 'Reset',
    onYes: async () => onReset(await resetProgress()),
    children: (
      <>
        <p>This removes {inWords([...done.keys()])} from this device. It cannot be undone.</p>
        <p>To keep a copy, save your progress to a file first. Your themes, your own songs and other settings stay.</p>
      </>
    ),
  });

  return (
    <>
      <button type="button" className="btn btn-quiet px-5 text-base" disabled={done.size === 0} onClick={ask}>
        <Icon name="again" />
        Reset progress
      </button>
      {question}
    </>
  );
}
