import { isBlackKey, midi, noteFromMidi, pitchClass } from '../music/notes.ts';
import { pressProps } from './press.ts';

export interface KeyMark {
  note: string;
  finger?: number;
  hand?: 'left' | 'right';
  /** Sounding now. */
  active?: boolean;
  /** Pressed and correct, shown with a tick. */
  ok?: boolean;
}

interface Props {
  /** First and last key. Both must be white keys. */
  from?: string;
  to?: string;
  marks?: readonly KeyMark[];
  /** Which white keys show their letter. */
  names?: 'all' | 'marked' | 'none';
  /** Describes the picture for people who cannot see it. */
  description: string;
  /** Makes every key a button. */
  onPress?: (note: string) => void;
  className?: string;
}

const KEY = 44;
const WHITE_HEIGHT = 172;
const BLACK_HEIGHT = 104;
const BLACK_WIDTH = 28;
const TOP = 26;

export function Keyboard({
  from = 'C4',
  to = 'B4',
  marks = [],
  names = 'marked',
  description,
  onPress,
  className,
}: Props) {
  const first = midi(from);
  const all = Array.from({ length: midi(to) - first + 1 }, (_, i) => noteFromMidi(first + i));
  const white = all.filter((note) => !isBlackKey(note));
  const markOf = (note: string) => marks.find((mark) => midi(mark.note) === midi(note));
  const letter = (note: string) => pitchClass(note);

  const keys = all.map((note) => {
    const black = isBlackKey(note);
    const whitesBefore = white.filter((other) => midi(other) < midi(note)).length;
    return { note, black, x: whitesBefore * KEY - (black ? BLACK_WIDTH / 2 : 0), mark: markOf(note) };
  });

  const drawKey = ({ note, black, x, mark }: (typeof keys)[number]) => {
    const width = black ? BLACK_WIDTH : KEY;
    const height = black ? BLACK_HEIGHT : WHITE_HEIGHT;
    const centre = x + width / 2;
    const dotY = black ? BLACK_HEIGHT - 18 : 124;
    const colour = mark?.active ? 'fill-now' : black ? 'fill-key-black' : 'fill-key-white';
    return (
      <g key={note}>
        <g
          className={mark?.active ? 'piano-key piano-key-down' : 'piano-key'}
          data-note={note}
          data-active={mark?.active || undefined}
        >
          <rect
            {...(onPress && {
              ...pressProps(() => onPress(note)),
              'aria-label': letter(note).replace('#', ' sharp'),
            })}
            x={x + 1}
            y={TOP}
            width={width - 2}
            height={height}
            rx={black ? 4 : 6}
            className={`${colour} stroke-key-black ${onPress ? 'cursor-pointer touch-manipulation' : ''}`}
            strokeWidth={mark?.active ? 4 : 2}
          />
          <g className="pointer-events-none">
            {!black && (names === 'all' || (names === 'marked' && mark)) && (
              <text x={centre} y={TOP + 162} fontSize="19" className="fill-key-black">
                {letter(note)}
              </text>
            )}
            {mark?.ok && (
              <path
                d={`M${centre - 9} ${TOP + dotY}l6 7 12-14`}
                fill="none"
                className="stroke-key-black"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {mark?.finger && !mark.ok && (
              <g className={`finger-${mark.finger}`}>
                <circle
                  cx={centre}
                  cy={TOP + dotY}
                  r={black ? 12 : 16}
                  fill="var(--finger)"
                  className="stroke-key-black"
                  strokeWidth="2"
                />
                <text x={centre} y={TOP + dotY + 6} fontSize="18" className="fill-on-finger">
                  {mark.finger}
                </text>
              </g>
            )}
          </g>
        </g>
        {mark?.hand && (
          <text x={centre} y="17" fontSize="17" className="fill-text">
            {mark.hand === 'left' ? 'L' : 'R'}
          </text>
        )}
      </g>
    );
  };

  return (
    <svg
      role={onPress ? 'group' : 'img'}
      aria-label={description}
      viewBox={`-2 0 ${white.length * KEY + 4} ${TOP + WHITE_HEIGHT + 8}`}
      className={`ground ${className ?? ''}`}
      fontWeight="700"
      textAnchor="middle"
    >
      {/* Black keys lie on top, so they are drawn last. */}
      {keys.filter((key) => !key.black).map(drawKey)}
      {keys.filter((key) => key.black).map(drawKey)}
    </svg>
  );
}
