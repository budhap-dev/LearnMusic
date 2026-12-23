import { pitchClass } from '../music/notes.ts';

interface Props {
  /** Natural notes, shown left to right: from C4 to A5 on a treble staff, or F2 to C4 on a bass staff. */
  notes: readonly string[];
  clef?: 'treble' | 'bass';
  showNames?: boolean;
  /** The note sounding now. */
  active?: number | null;
  description: string;
  className?: string;
}

const GAP = 14;
const BOTTOM = 104;
const FIRST = 92;
const SPACE = 46;

const letters = 'CDEFGAB';
/** Steps above middle C, counting letters only. */
const steps = (note: string) => letters.indexOf(note[0]!) + (Number(note.at(-1)) - 4) * 7;
/** The bottom line is E4 on a treble staff, and G2 on a bass staff. Each step is half a gap. */
const bottomLine = { treble: steps('E4'), bass: steps('G2') };

/** A treble staff, for the right hand, or a bass staff, for the left. */
export function Staff({ notes, clef = 'treble', showNames = false, active, description, className }: Props) {
  const width = Math.max(220, FIRST + notes.length * SPACE);
  const gLine = BOTTOM - GAP;
  const fLine = BOTTOM - 3 * GAP;
  const noteY = (note: string) => BOTTOM - ((steps(note) - bottomLine[clef]) * GAP) / 2;
  // Middle C has a line of its own: below a treble staff and above a bass staff. E2 is below the bass staff.
  const ledger = (note: string) => note === 'C4' || (clef === 'bass' && note === 'E2');
  return (
    <svg
      role="img"
      aria-label={description}
      viewBox={`0 18 ${width} ${showNames ? 142 : 122}`}
      className={`ground ${className ?? ''}`}
      fontWeight="700"
      textAnchor="middle"
    >
      {[0, 1, 2, 3, 4].map((line) => (
        <line
          key={line}
          x1="8"
          x2={width - 8}
          y1={BOTTOM - line * GAP}
          y2={BOTTOM - line * GAP}
          className="stroke-text"
          strokeWidth="2"
        />
      ))}
      {clef === 'treble' ? (
        /* The treble clef curls around the G line. */
        <g transform={`translate(38 ${gLine})`} className="stroke-text" strokeLinecap="round">
          <path
            d="M1 6C-8 5-8-8 3-9 16-10 19 9 4 13-14 16-21-5-8-20 2-31 13-38 11-54 10-65 2-63 0-50-1-38 6 8 8 28 9 39-3 42-6 34"
            fill="none"
            strokeWidth="4"
          />
          <circle cx="-4" cy="33" r="3.5" className="fill-text" strokeWidth="1" />
        </g>
      ) : (
        /* The bass clef starts on the F line, and its two dots sit either side of it. */
        <g transform={`translate(28 ${fLine})`} className="stroke-text" strokeLinecap="round">
          <circle r="5" className="fill-text" strokeWidth="1" />
          <path d="M-3 0C-3-14 26-16 26 3 26 22 8 36-10 44" fill="none" strokeWidth="4" />
          <circle cx="36" cy={-GAP / 2} r="3" className="fill-text" strokeWidth="1" />
          <circle cx="36" cy={GAP / 2} r="3" className="fill-text" strokeWidth="1" />
        </g>
      )}
      {notes.map((note, index) => {
        const x = FIRST + (index + 0.5) * SPACE;
        const y = noteY(note);
        const now = index === active;
        const stemUp = y > BOTTOM - 2 * GAP;
        return (
          <g key={index} data-active={now || undefined}>
            {now && (
              <rect x={x - 20} y="22" width="40" height="112" rx="10" className="fill-now stroke-on-now" strokeWidth="3" />
            )}
            {ledger(note) && (
              <line x1={x - 16} x2={x + 16} y1={y} y2={y} className={now ? 'stroke-on-now' : 'stroke-text'} strokeWidth="2" />
            )}
            <line
              x1={stemUp ? x + 8 : x - 8}
              x2={stemUp ? x + 8 : x - 8}
              y1={y}
              y2={stemUp ? y - 44 : y + 44}
              className={now ? 'stroke-on-now' : 'stroke-text'}
              strokeWidth="3"
            />
            <ellipse
              cx={x}
              cy={y}
              rx="9.5"
              ry="7"
              transform={`rotate(-20 ${x} ${y})`}
              className={now ? 'fill-on-now' : 'fill-text'}
            />
            {showNames && (
              <text x={x} y="154" fontSize="19" className="fill-text">
                {pitchClass(note)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
