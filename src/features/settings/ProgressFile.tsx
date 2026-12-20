import { useRef, useState } from 'react';
import { Icon } from '../../app/components/icons.tsx';
import { exportProgress, importProgress, loadProgress } from '../../storage/progress.ts';
import { ResetProgress } from './ResetProgress.tsx';

/** Saves progress to a file and reads it back, to move between devices. Or starts again. */
export function ProgressFile() {
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [message, setMessage] = useState('');

  const save = async () => {
    await loadProgress();
    const url = URL.createObjectURL(new Blob([exportProgress()], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pick-and-keys-progress.json';
    link.click();
    URL.revokeObjectURL(url);
    setMessage('Saved to your downloads.');
  };

  const open = async (file: File | undefined) => {
    if (!file) return;
    try {
      const count = await importProgress(await file.text());
      setMessage(`Added ${count} finished ${count === 1 ? 'lesson' : 'lessons'}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'That file could not be read.');
    }
  };

  const reset = (worked: boolean) => {
    setMessage(
      worked
        ? 'Your progress is reset. Learn starts at the first lesson again.'
        : 'Your progress could not be removed, so nothing has changed. Try again in a moment.',
    );
    // The button that was pressed cannot be used any more, so it would lose the focus.
    if (worked) heading.current?.focus();
  };

  return (
    <section className="space-y-3">
      <h2 ref={heading} tabIndex={-1} className="font-sans text-base font-semibold font-stretch-normal outline-none">
        Your progress
      </h2>
      <p className="text-muted">
        Settings and progress are saved on this device only. To move your progress to another device,
        save it to a file and open it there.
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-quiet px-5 text-base" onClick={() => void save()}>
          <Icon name="save" />
          Save to a file
        </button>
        <button type="button" className="btn btn-quiet px-5 text-base" onClick={() => input.current?.click()}>
          <Icon name="open" />
          Open a file
        </button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          aria-label="Progress file"
          hidden
          onChange={(event) => {
            void open(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
        <ResetProgress onReset={reset} />
      </div>
      <p role="status" className="min-h-6 font-semibold">
        {message}
      </p>
    </section>
  );
}
