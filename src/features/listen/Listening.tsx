import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from '../../app/components/icons.tsx';
import { pitchClass } from '../../music/notes.ts';
import { useReducedMotion } from '../../storage/useReducedMotion.ts';
import { useScreenAwake } from '../player/PlayerControls.tsx';
import type { MelodyNote } from '../player/melody.ts';
import type { Mark } from './ownPace.ts';
import type { OwnPaceListening } from './useOwnPace.ts';

/** The note, and where it is on the neck. */
function nameOf({ note, guitar }: MelodyNote) {
  const name = pitchClass(note);
  if (!guitar) return name;
  return `${name}, string ${guitar.string}, ${guitar.fret === 0 ? 'open' : `fret ${guitar.fret}`}`;
}

function advice({ status, done, waiting, pace }: OwnPaceListening): string {
  if (status === 'asking') return 'Waiting for the microphone…';
  if (status === 'room') return 'Stay quiet for a second. The app is listening to the room.';
  if (status === 'hearing') return 'Listening…';
  if (done || !waiting) return 'That was the last note. The marks below show how each one went.';
  if (status !== 'waiting') return 'The microphone is off.';
  const name = nameOf(waiting);
  if (pace.last === 'matched') return `Matched. Now play ${name}.`;
  if (pace.last === 'not sure') return `Not sure. Play ${name} again, or skip it.`;
  if (pace.last === 'try again') return `Try again: ${name}.`;
  return `Play ${name}.`;
}

interface ControlsProps {
  listening: OwnPaceListening;
  /** Back to the player with sound. */
  onLeave: () => void;
}

/** In place of Play and speed while the app listens: what to play, and a way out at any time. */
export function ListenControls({ listening, onLeave }: ControlsProps) {
  const { status, on, done, meter, start, skip, restart, stop } = listening;
  useScreenAwake(on);
  const reduced = useReducedMotion();
  const group = useRef<HTMLDivElement>(null);

  // As when music starts: the whole player comes into view, which matters most on a phone held sideways.
  useEffect(() => {
    group.current?.closest('.player')?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }, [reduced]);
  const leave = () => {
    stop();
    onLeave();
  };

  return (
    <div ref={group} role="group" aria-label="Listening" className="mx-auto max-w-xl space-y-2">
      {status === 'missing' ? (
        <p className="font-semibold">
          No microphone was found. Check that one is connected, and that the address of this page starts with https.
        </p>
      ) : status === 'refused' ? (
        <p role="alert" className="font-semibold">
          The app could not use the microphone. Allow it in your browser’s settings for this page, then try again.
        </p>
      ) : (
        <>
          <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-tint short:h-1.5">
            <div ref={meter} className="h-full origin-left scale-x-0 bg-text" />
          </div>
          <p role="status" className="min-h-14 text-lg leading-snug font-bold short:min-h-0 short:text-base">
            {advice(listening)}
          </p>
        </>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {on && !done && (
          <button type="button" onClick={skip} className="btn btn-quiet text-base short:min-h-11 short:px-3">
            <Icon name="next" />
            Skip this note
          </button>
        )}
        {!on && !done && status !== 'asking' && status !== 'missing' && (
          <button type="button" onClick={() => void start()} className="btn btn-primary text-base short:min-h-11 short:px-3">
            <Icon name="microphone" />
            {status === 'refused' ? 'Try again' : 'Carry on'}
          </button>
        )}
        {/* Held sideways, there is only room for the icon. */}
        <button
          type="button"
          onClick={restart}
          disabled={status === 'asking'}
          className="btn btn-quiet text-base short:size-11 short:min-h-11 short:p-0"
        >
          <Icon name="again" />
          <span className="short:sr-only">Start again</span>
        </button>
        <button type="button" onClick={leave} className="min-h-11 px-3 font-semibold underline">
          Stop listening
        </button>
      </div>
    </div>
  );
}

const marks: Record<Mark, { word: string; symbol: ReactNode }> = {
  matched: { word: 'matched', symbol: <Icon name="check" className="size-4" /> },
  'not sure': { word: 'not sure', symbol: '?' },
  'try again': { word: 'try again', symbol: <Icon name="again" className="size-4" /> },
  skipped: { word: 'skipped', symbol: '–' },
};

interface MarksProps {
  notes: readonly MelodyNote[];
  listening: OwnPaceListening;
}

/** Every note in order, with what the app heard. There is no score. */
export function NoteMarks({ notes, listening: { pace } }: MarksProps) {
  return (
    <section aria-labelledby="how-each-note-went" className="card space-y-3 p-4">
      <h2 id="how-each-note-went" className="text-xl">
        How each note went
      </h2>
      <ol aria-label="Each note, in order" className="flex flex-wrap gap-1.5">
        {notes.map(({ note }, i) => {
          const mark = pace.marks[i];
          const now = i === pace.at;
          return (
            <li
              key={i}
              aria-current={now ? 'step' : undefined}
              className={`grid h-12 w-10 place-content-center justify-items-center rounded-lg border-2 leading-none font-bold ${
                now ? 'border-text' : mark ? 'border-transparent bg-tint' : 'border-tint text-muted'
              }`}
            >
              <span>{pitchClass(note)}</span>
              <span aria-hidden="true" className="grid h-4 place-items-center">
                {mark && marks[mark].symbol}
              </span>
              <span className="sr-only">, {mark ? marks[mark].word : now ? 'play this now' : 'still to play'}</span>
            </li>
          );
        })}
      </ol>
      <ul aria-label="What the marks mean" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {Object.values(marks).map(({ word, symbol }) => (
          <li key={word} className="flex items-center gap-1">
            <span aria-hidden="true" className="grid w-4 place-items-center font-bold">
              {symbol}
            </span>
            {word}
          </li>
        ))}
      </ul>
    </section>
  );
}
