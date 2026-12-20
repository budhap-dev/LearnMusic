import { useId, useRef, type ReactNode } from 'react';

interface Props {
  title: string;
  children: ReactNode;
  /** The safe choice. It has the focus when the question opens. */
  no: string;
  yes: string;
  onYes: () => void | Promise<void>;
}

/** Asks before something is removed. Escape and a press outside mean no. */
export function useAsk({ title, children, no, yes, onYes }: Props) {
  const panel = useRef<HTMLDialogElement>(null);
  const id = useId();
  const close = () => panel.current?.close();
  const agree = () => {
    // First, because closing gives the focus back, and `onYes` may want it somewhere else.
    close();
    void onYes();
  };
  return {
    ask: () => panel.current?.showModal(),
    question: (
      <dialog
        ref={panel}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-text`}
        // A press outside the panel lands on the dialog itself.
        onClick={(event) => event.target === event.currentTarget && close()}
        className="paint m-auto w-[calc(100%-2rem)] max-w-md rounded-xl p-0 text-text backdrop:bg-lane/60"
      >
        <div className="space-y-4 p-5">
          <h2 id={`${id}-title`}>{title}</h2>
          <div id={`${id}-text`} className="space-y-2">
            {children}
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary grow" onClick={close}>
              {no}
            </button>
            <button type="button" className="btn btn-quiet grow" onClick={agree}>
              {yes}
            </button>
          </div>
        </div>
      </dialog>
    ),
  };
}
