import type { ReactNode } from 'react';
import { openString } from '../music/guitar.ts';
import { pitchClass } from '../music/notes.ts';
import { Neck } from './Neck.tsx';
import type { Box } from './useBox.ts';

interface Props {
  box: Box;
  leftHanded?: boolean;
  /** Bone edges, where the neck does not reach the edge of the screen. */
  edges?: boolean;
  lit?: readonly number[];
  ringing?: Readonly<Partial<Record<number, number>>>;
  /** What to press for each string. It covers the whole string. */
  children: (string: number) => ReactNode;
}

/** The top of the neck, upright, with the whole of each string to press. It fills its container. */
export function StringNeck({ box, leftHanded = false, edges, lit, ringing, children }: Props) {
  const strings = leftHanded ? [1, 2, 3, 4, 5, 6] : [6, 5, 4, 3, 2, 1];
  return (
    <div className="absolute inset-0">
      <Neck
        length={box.height}
        breadth={box.width}
        head={72}
        frets={3}
        leftHanded={leftHanded}
        edges={edges}
        lit={lit}
        ringing={ringing}
        className="size-full"
      />
      {/* Six equal columns put each one over its string. */}
      <div className="absolute inset-0 grid grid-cols-6 text-pearl">
        {strings.map((string) => (
          <div key={string} className="relative">
            {children(string)}
          </div>
        ))}
      </div>
    </div>
  );
}

interface LabelProps {
  string: number;
  chosen?: boolean;
  tuned?: boolean;
}

/** The number and the note of a string, on the head of the neck. */
export function StringLabel({ string, chosen = false, tuned = false }: LabelProps) {
  return (
    <span
      className={`mx-auto mt-1.5 grid h-15 w-11 max-w-full content-center rounded-lg text-center leading-tight font-bold ${
        chosen ? 'bg-pearl text-lane' : ''
      }`}
    >
      <span className="text-sm">
        {string}
        {tuned && <span className={chosen ? '' : 'text-ok'}> ✓</span>}
      </span>
      <span className="text-2xl">{pitchClass(openString(string))}</span>
    </span>
  );
}
