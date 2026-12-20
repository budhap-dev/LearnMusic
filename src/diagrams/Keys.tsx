import { isBlackKey, midi, noteFromMidi, pitchClass } from '../music/notes.ts';
import type { Area, Moves } from './Neck.tsx';
import { pressProps } from './press.ts';

export interface KeyMark {
  note: string;
  finger?: number;
  hand?: 'left' | 'right';
  /** Sounding now. */
  active?: boolean;
  /** Pressed and correct, shown with a tick. */
  ok?: boolean;
  /** Finished, shown in a shade. */
  done?: boolean;
  /** Just finished: the key goes down and comes up once. */
  lands?: boolean;
  /** A small mark, where keys are too narrow for words: a finished step, or the next one. */
  small?: 'note' | 'ring';
}

interface Props {
  /** First and last key. Both must be white keys. */
  from?: string;
  to?: string;
  marks?: readonly KeyMark[];
  /** Which white keys show their letter. */
  names?: 'all' | 'marked' | 'none';
  /** The low keys at the top and the front edges on the right. */
  upright?: boolean;
  /** How long the white keys are, from the felt to the front edge. */
  depth?: number;
  /** How wide each white key is. Without it, they are all the same. */
  sizes?: readonly number[];
  /** Fills a box of this size, in place of `depth` and `sizes`. */
  box?: { width: number; height: number };
  /** Decoration for a moment. It goes over the keys, and in a sweep the white keys dip in turn. */
  moves?: Moves;
  /** Describes the picture. Without it, the picture is hidden from screen readers. */
  description?: string;
  /** Makes every key a button. */
  onPress?: (note: string) => void;
  className?: string;
}

const KEY = 44;
const FRONT = 8;

/** Piano keys, with the strip of felt behind them. */
export function Keys({
  from = 'C4',
  to = 'B4',
  marks = [],
  names = 'marked',
  upright = false,
  depth: long = 172,
  sizes,
  box: fill,
  moves,
  description,
  onPress,
  className,
}: Props) {
  const first = midi(from);
  const all = Array.from({ length: midi(to) - first + 1 }, (_, i) => noteFromMidi(first + i));
  const white = all.filter((note) => !isBlackKey(note));
  // A few keys on a wide screen would be squares, so they leave room at the sides.
  const widest = fill ? fill.height * 0.42 : 0;
  const widths = white.map((_, i) => (fill ? Math.min(fill.width / white.length, widest) : (sizes?.[i] ?? KEY)));
  const startOf = (index: number) => widths.slice(0, index).reduce((sum, width) => sum + width, 0);
  const total = startOf(white.length);
  const blackWidth = Math.min(...widths) * 0.62;
  // The letters for the hands sit on the felt.
  const felt = marks.some((mark) => mark.hand) ? 26 : 12;
  const depth = fill ? fill.height - felt - 5 : long;
  // Fingers are as large as the keys allow, between the black keys and the letters.
  const finger = { white: Math.min(widths[0]! * 0.37, 24, Math.max(13, (depth * 0.4 - FRONT - 24) / 2)), black: Math.min(blackWidth * 0.44, 18) };

  // From a place along the keys, and a distance from the back, to a place on the screen.
  const box = (along: number, back: number, width: number, length: number) =>
    upright
      ? { x: back, y: along, width: length, height: width }
      : { x: along, y: back, width, height: length };
  const point = (along: number, back: number) => (upright ? { x: back, y: along } : { x: along, y: back });

  const keys = all.map((note) => {
    const black = isBlackKey(note);
    const before = white.filter((other) => midi(other) < midi(note)).length;
    return {
      note,
      black,
      width: black ? blackWidth : widths[before]!,
      along: startOf(before) - (black ? blackWidth / 2 : 0),
      mark: marks.find((mark) => midi(mark.note) === midi(note)),
    };
  });

  const { sweep } = moves ?? {};
  const dip = upright ? 'animate-press-in' : 'animate-press-down';

  const drawKey = ({ note, black, along, width, mark }: (typeof keys)[number]) => {
    const dips = mark?.lands || (sweep && !black);
    const length = black ? depth * 0.6 : depth;
    const centre = along + width / 2;
    const r = black ? finger.black : finger.white;
    // On short keys, the finger moves up to leave room for the letter.
    const dot = point(centre, felt + (black ? length - 18 : Math.min(depth * 0.72, depth - FRONT - 28 - r)));
    const colour = mark?.active ? 'fill-now' : black ? 'fill-key-black' : mark?.done ? 'fill-bone' : 'fill-key-white';
    const letter = point(centre, felt + length - FRONT - 12);
    return (
      <g key={note} data-slide={`key ${note}`} data-stretch={!black || undefined}>
        <g
          className={`piano-key ${mark?.active ? (upright ? 'piano-key-in' : 'piano-key-down') : ''} ${
            dips ? `decor ${dip}` : ''
          }`}
          style={sweep && { animationDelay: `${white.indexOf(note) * sweep.gap}ms` }}
          data-note={note}
          data-active={mark?.active || undefined}
        >
          <rect
            {...box(along + (black ? 0 : 0.75), felt - 6, width - (black ? 0 : 1.5), length + 6)}
            rx={black ? 3 : 5}
            className={black ? 'fill-key-black' : 'fill-fret'}
          />
          <rect
            {...(onPress && {
              ...pressProps(() => onPress(note)),
              'aria-label': pitchClass(note).replace('#', ' sharp'),
            })}
            {...box(along + (black ? 0 : 0.75), felt - 6, width - (black ? 0 : 1.5), length + 6 - (black ? 0 : FRONT))}
            rx={black ? 3 : 4}
            className={`${colour} ${onPress ? 'cursor-pointer touch-manipulation' : ''}`}
            strokeWidth={black && mark?.active ? 3 : undefined}
            stroke={black && mark?.active ? 'var(--key-black)' : undefined}
          />
          <g className="pointer-events-none">
            {!black && (names === 'all' || (names === 'marked' && mark)) && (
              <text x={letter.x} y={letter.y + (upright ? 7 : 3)} fontSize="19" className="fill-key-black">
                {pitchClass(note)}
              </text>
            )}
            {mark?.ok && (
              <path
                d={`M${dot.x - 9} ${dot.y}l6 7 12-14`}
                fill="none"
                className="stroke-key-black"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {mark?.small && (
              <circle
                cx={dot.x}
                cy={dot.y}
                r={Math.min(width * 0.3, 9)}
                className={mark.small === 'note' ? 'fill-key-black' : 'fill-none stroke-key-black'}
                strokeWidth={mark.small === 'ring' ? Math.min(width * 0.14, 4) : undefined}
              />
            )}
            {mark?.finger && !mark.ok && (
              <g className={`finger-${mark.finger}`}>
                <circle
                  cx={dot.x}
                  cy={dot.y}
                  r={r}
                  fill="var(--finger)"
                  className="stroke-key-black"
                  strokeWidth="2"
                />
                <text x={dot.x} y={dot.y + r * 0.38} fontSize={r * 1.12} className="fill-on-finger">
                  {mark.finger}
                </text>
              </g>
            )}
          </g>
        </g>
      </g>
    );
  };

  const { width, height } = box(0, 0, total, felt + depth + 5);
  const area: Area = { width, height, sideways: !upright, leftHanded: false, base: upright ? 'right' : 'bottom' };
  return (
    <svg
      role={description ? (onPress ? 'group' : 'img') : undefined}
      aria-label={description}
      aria-hidden={description ? undefined : true}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      fontWeight="700"
      textAnchor="middle"
    >
      <rect {...box(0, 0, total, felt + depth - 4)} className="fill-key-black" />
      {/* Black keys lie on top, so they are drawn after the white ones. */}
      {keys.filter((key) => !key.black).map(drawKey)}
      {keys.filter((key) => key.black).map(drawKey)}
      {moves?.under?.(area)}
      {moves?.over?.(area)}
      <rect {...box(0, 0, total, felt)} className="fill-felt" />
      {keys.map(({ note, along, width: size, mark }) => {
        if (!mark?.hand) return null;
        const { x, y } = point(along + size / 2, felt / 2);
        return (
          <text key={note} x={x} y={y + 6} fontSize="17" className="fill-pearl">
            {mark.hand === 'left' ? 'L' : 'R'}
          </text>
        );
      })}
    </svg>
  );
}
