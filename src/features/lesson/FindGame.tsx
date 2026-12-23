import { useState } from 'react';
import { playNow } from '../../audio/output.ts';
import { Fretboard } from '../../diagrams/Fretboard.tsx';
import { Keys } from '../../diagrams/Keys.tsx';
import { Staff } from '../../diagrams/Staff.tsx';
import { noteAt } from '../../music/guitar.ts';
import { pitchClass, soundsSame } from '../../music/notes.ts';
import { usePreferences } from '../../storage/preferences.ts';
import { filled, Stage } from '../player/Stage.tsx';

type Answer = { right: boolean; pressed: string } | null;

function useGame<T>(targets: readonly T[]) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<Answer>(null);
  const target = targets[index];
  return {
    target,
    index,
    answer,
    guess: (right: boolean, pressed: string) => {
      setAnswer({ right, pressed });
      if (right) setIndex(index + 1);
    },
    restart: () => {
      setIndex(0);
      setAnswer(null);
    },
  };
}

interface FrameProps {
  prompt: string | undefined;
  index: number;
  total: number;
  answer: Answer;
  onRestart: () => void;
  children: React.ReactNode;
}

function Frame({ prompt, index, total, answer, onRestart, children }: FrameProps) {
  return (
    <div className="space-y-4 short:space-y-2 short:[--neck:clamp(9.5rem,100dvh-10rem,16rem)]">
      <div className="column">
        <div className="flex min-h-14 items-center justify-between gap-3 tile px-5 py-2 short:min-h-11 short:py-0">
          <p className="text-xl font-bold">{prompt ?? 'You found them all!'}</p>
          {prompt ? (
            <p className="shrink-0 font-semibold">
              {index + 1} of {total}
            </p>
          ) : (
            <button type="button" onClick={onRestart} className="min-h-11 shrink-0 font-bold underline">
              Play again
            </button>
          )}
        </div>
      </div>
      {children}
      <p role="status" className="column min-h-7 text-lg font-semibold">
        {answer && (
          <span key={`${index} ${answer.pressed}`} className="decor inline-block animate-pop">
            {answer.right ? `✓ Yes, that is ${answer.pressed}.` : `That was ${answer.pressed}. Have another go.`}
          </span>
        )}
      </p>
    </div>
  );
}

interface FindKeysProps {
  from: string;
  to: string;
  notes: string[];
  ask: 'name' | 'staff';
  clef: 'treble' | 'bass';
}

export function FindKeys({ from, to, notes, ask, clef }: FindKeysProps) {
  const game = useGame(notes);
  const [last, setLast] = useState<{ note: string; ok: boolean }>();
  const { target } = game;
  const prompt = target && (ask === 'staff' ? 'Which key is this?' : `Find ${pitchClass(target)}`);

  return (
    <Frame prompt={prompt} index={game.index} total={notes.length} answer={game.answer} onRestart={game.restart}>
      {ask === 'staff' && (
        <Staff
          notes={[target ?? notes.at(-1)!]}
          clef={clef}
          description={`A note on the staff: ${pitchClass(target ?? notes.at(-1)!)}`}
          className="mx-auto w-56 short:w-36"
        />
      )}
      <Stage height={ask === 'staff' ? 'h-40 short:h-28' : 'h-(--neck)'}>
        {(box) => (
          <Keys
            from={from}
            to={to}
            box={box}
            names={ask === 'staff' ? 'all' : 'marked'}
            description="Keys to press"
            marks={last ? [{ note: last.note, active: true, ok: last.ok }] : []}
            onPress={(note) => {
              playNow('piano', [note]);
              // Any C is a correct C, unless the staff shows exactly which one.
              const right =
                target !== undefined &&
                (ask === 'staff' ? soundsSame(note, target) : pitchClass(note) === pitchClass(target));
              setLast({ note, ok: right });
              if (target) game.guess(right, pitchClass(note).replace('#', ' sharp'));
            }}
            className={filled}
          />
        )}
      </Stage>
    </Frame>
  );
}

export function FindFrets({ places }: { places: { string: number; fret: number }[] }) {
  const leftHanded = usePreferences().guitarHand === 'left';
  const game = useGame(places);
  const [last, setLast] = useState<{ string: number; fret: number }>();
  const { target } = game;
  const prompt =
    target && `Find ${pitchClass(noteAt(target.string, target.fret))} on string ${target.string}`;

  return (
    <Frame prompt={prompt} index={game.index} total={places.length} answer={game.answer} onRestart={game.restart}>
      <Stage height="h-(--neck)">
        {(box) => (
          <Fretboard
            leftHanded={leftHanded}
            length={box.width}
            breadth={box.height}
            description="Places to press"
            notes={last ? [{ ...last, active: true, label: pitchClass(noteAt(last.string, last.fret)) }] : []}
            onPress={(string, fret) => {
              const note = noteAt(string, fret);
              playNow('guitar', [note]);
              setLast({ string, fret });
              if (!target) return;
              const right = string === target.string && fret === target.fret;
              game.guess(right, `${pitchClass(note).replace('#', ' sharp')} on string ${string}`);
            }}
            className={filled}
          />
        )}
      </Stage>
    </Frame>
  );
}
