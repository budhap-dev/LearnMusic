import { useState } from 'react';
import { playNow } from '../../audio/transport.ts';
import { openString } from '../../music/guitar.ts';
import { pitchClass } from '../../music/notes.ts';

const places = ['thickest, lowest', '', '', '', '', 'thinnest, highest'];

/** The six open strings, to hear and to tune by. */
export function StringButtons() {
  const [last, setLast] = useState<{ string: number; times: number }>();
  return (
    <ul className="mx-auto max-w-md space-y-2">
      {[6, 5, 4, 3, 2, 1].map((string, i) => {
        const now = last?.string === string;
        const note = pitchClass(openString(string));
        return (
          <li key={string}>
            <button
              type="button"
              onClick={() => {
                playNow('guitar', [openString(string)]);
                setLast({ string, times: (last?.times ?? 0) + 1 });
              }}
              className={`flex min-h-12 w-full items-center gap-3 rounded-(--r-field) border-3 px-3 text-left ${
                now ? 'border-on-now bg-now text-on-now' : 'border-transparent bg-surface'
              }`}
            >
              <span className="w-6 text-center text-lg font-bold">
                <span className="sr-only">Play string </span>
                {string}
              </span>
              <span className="relative h-4 grow">
                <span
                  key={now ? last.times : 0}
                  className={`absolute inset-x-0 top-1/2 rounded-full bg-current ${now ? 'decor animate-ring' : ''}`}
                  style={{ height: `${1 + string * 0.8}px` }}
                />
              </span>
              <span className="sr-only">{places[i]}, note </span>
              <span className="w-8 text-center text-2xl font-bold">{note}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
