import { noteAt } from '../music/guitar.ts';
import { pressProps } from './press.ts';

export interface FretboardNote {
  string: number;
  fret: number;
  finger?: number;
  /** Sounding now. */
  active?: boolean;
  /** Text to show instead of the finger number. */
  label?: string;
}

interface Props {
  notes?: readonly FretboardNote[];
  frets?: number;
  leftHanded?: boolean;
  /** Describes the picture for people who cannot see it. */
  description: string;
  /** Makes every place on the neck a button. */
  onPress?: (string: number, fret: number) => void;
  className?: string;
}

const NUT = 68;
const FRET_GAP = 76;
const TOP = 24;
const STRING_GAP = 34;
const inlays = [3, 5, 7, 9];

/** The neck as a player sees tab: string 1 at the top, the nut on the left. */
export function Fretboard({
  notes = [],
  frets = 4,
  leftHanded = false,
  description,
  onPress,
  className,
}: Props) {
  const width = NUT + frets * FRET_GAP + 14;
  const bottom = TOP + 5 * STRING_GAP;
  const flip = (x: number) => (leftHanded ? width - x : x);
  const placeX = (fret: number) => flip(fret === 0 ? NUT - 25 : NUT + (fret - 0.5) * FRET_GAP);
  const stringY = (string: number) => TOP + (string - 1) * STRING_GAP;
  const boardLeft = Math.min(flip(NUT), flip(NUT + frets * FRET_GAP));

  return (
    <svg
      role={onPress ? 'group' : 'img'}
      aria-label={description}
      viewBox={`0 0 ${width} ${bottom + 46}`}
      className={`ground ${className ?? ''}`}
      fontWeight="700"
      textAnchor="middle"
    >
      <rect x={boardLeft} y={TOP - 14} width={frets * FRET_GAP} height={bottom - TOP + 28} rx="4" className="fill-wood" />
      {inlays
        .filter((fret) => fret <= frets)
        .map((fret) => (
          <circle key={fret} cx={placeX(fret)} cy={(TOP + bottom) / 2} r="8" className="fill-fret" />
        ))}
      {Array.from({ length: frets + 1 }, (_, fret) => (
        <line
          key={fret}
          x1={flip(NUT + fret * FRET_GAP)}
          x2={flip(NUT + fret * FRET_GAP)}
          y1={TOP - 14}
          y2={bottom + 14}
          className={fret === 0 ? 'stroke-text' : 'stroke-fret'}
          strokeWidth={fret === 0 ? 8 : 3}
        />
      ))}
      {Array.from({ length: frets }, (_, i) => (
        <text key={i} x={placeX(i + 1)} y={bottom + 38} fontSize="16" className="fill-muted">
          {i + 1}
        </text>
      ))}
      {[1, 2, 3, 4, 5, 6].map((string) => {
        const active = notes.some((note) => note.active && note.string === string);
        const y = stringY(string);
        return (
          <g key={string}>
            {active && <line x1={flip(NUT - 12)} x2={flip(width)} y1={y} y2={y} className="stroke-on-now" strokeWidth="9" />}
            <line
              x1={flip(NUT - 12)}
              x2={flip(width)}
              y1={y}
              y2={y}
              className={active ? 'stroke-now' : 'stroke-string'}
              strokeWidth={active ? 5 : 1.2 + string * 0.45}
            />
            <text x={flip(9)} y={y + 6} fontSize="16" className="fill-muted">
              {string}
            </text>
          </g>
        );
      })}

      {onPress &&
        [1, 2, 3, 4, 5, 6].flatMap((string) =>
          Array.from({ length: frets + 1 }, (_, fret) => (
            <rect
              key={`${string}-${fret}`}
              {...pressProps(() => onPress(string, fret))}
              aria-label={fret === 0 ? `String ${string}, open` : `String ${string}, fret ${fret}`}
              x={fret === 0 ? Math.min(flip(22), flip(NUT - 5)) : placeX(fret) - FRET_GAP / 2 + 2}
              y={stringY(string) - STRING_GAP / 2}
              width={fret === 0 ? NUT - 27 : FRET_GAP - 4}
              height={STRING_GAP}
              rx="6"
              className="press-area"
            />
          )),
        )}

      {notes.map(({ string, fret, finger, active, label }) => (
        <g
          key={`${string}-${fret}`}
          className={`pointer-events-none ${finger ? `finger-${finger}` : ''}`}
          style={{ transform: `translate(${placeX(fret)}px, ${stringY(string)}px)` }}
          data-note={noteAt(string, fret)}
          data-active={active || undefined}
        >
          <circle
            r={active ? 17 : 14}
            className={active ? 'fill-now stroke-on-now' : finger ? 'fill-(--finger)' : 'fill-surface stroke-text'}
            strokeWidth="3"
          />
          <text y="6" fontSize="16" className={active ? 'fill-on-now' : finger ? 'fill-on-finger' : 'fill-text'}>
            {label ?? (finger || noteAt(string, fret).replace(/\d/, ''))}
          </text>
        </g>
      ))}
    </svg>
  );
}
