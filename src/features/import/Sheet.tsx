import { tidyChord } from '../../music/chords.ts';
import type { SheetLine, SheetPart } from './chordpro.ts';

/** One piece for each word, so that a long line breaks between words. The chord stays with the first. */
const words = ({ chord, text }: SheetPart) =>
  (text.match(/\s*\S+\s*/g) ?? [text]).map((word, i) => ({ word, chord: i === 0 ? chord : undefined }));

/** The words of the student's own file, with each chord above the place it is played. */
export function Sheet({ lines, show }: { lines: SheetLine[]; show: (chord: string) => string }) {
  return (
    <section aria-labelledby="sheet" className="card p-4">
      <h2 id="sheet" className="mb-3 text-xl">
        Words and chords
      </h2>
      {lines.map(({ kind, parts }, i) => {
        if (parts.length === 0) return <div key={i} className="h-4" />;
        if (kind === 'heading') {
          return (
            <h3 key={i} className="pt-2 font-sans text-base font-bold font-stretch-normal">
              {parts[0]!.text}
            </h3>
          );
        }
        const pieces = parts.flatMap(words);
        const hasChords = pieces.some(({ chord }) => chord);
        return (
          <p key={i} className="flex flex-wrap items-end leading-snug">
            {pieces.map(({ word, chord }, piece) => (
              <span key={piece} className="min-w-0 whitespace-pre-wrap wrap-anywhere">
                {hasChords && (
                  <span className="block min-h-6 pr-1.5 font-bold">{chord && (tidyChord(chord) ? show(chord) : chord)}</span>
                )}
                {word}
              </span>
            ))}
          </p>
        );
      })}
    </section>
  );
}
