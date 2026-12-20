import { useRef, type ReactNode } from 'react';
import { Icon } from '../../app/components/icons.tsx';

/** Opens a panel with every choice about how a song is played. The music carries on behind it. */
export function useSetUp(choices: ReactNode) {
  const panel = useRef<HTMLDialogElement>(null);
  const open = () => panel.current?.showModal();
  const close = () => panel.current?.close();
  return {
    open,
    panel: (
      <dialog
        ref={panel}
        aria-labelledby="set-up"
        // A press outside the panel lands on the dialog itself.
        onClick={(event) => event.target === event.currentTarget && close()}
        className="paint mx-auto mt-auto mb-0 max-h-[88dvh] w-full max-w-xl overscroll-contain rounded-t-2xl p-0 text-text backdrop:bg-lane/60 sm:mb-auto sm:rounded-2xl"
      >
        <div className="space-y-5 px-safe pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6">
          <div className="flex items-center justify-between">
            <h2 id="set-up">Set up</h2>
            <button type="button" aria-label="Close" onClick={close} className="-mr-2 grid size-11 cursor-pointer place-items-center rounded-xl">
              <Icon name="close" className="size-7" />
            </button>
          </div>
          {choices}
        </div>
      </dialog>
    ),
  };
}
