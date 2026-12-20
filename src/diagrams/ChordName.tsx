import type { CSSProperties } from 'react';

interface Props {
  children: string;
  /** One width for every name, for rows and lists of chords. */
  list?: boolean;
  /** Sets the size of the letters. */
  className?: string;
}

/** How wide the letters of a chord name are, in percent, so that every name fits at one height. */
export function chordWidth(name: string): number {
  if (name.length === 1) return 150;
  if (name.length === 2) return 90;
  return name.length <= 4 ? 65 : 50;
}

/**
 * How wide a chord name is, counted in its own height, as `--w`. Divide by it to make the
 * letters smaller only where a long name would push something else out of its place.
 */
export const widthOf = (name: string) =>
  ({ '--w': [1.05, 1.6, 2.05, 2.6][name.length - 1] ?? 2.9 }) as CSSProperties;

/**
 * A chord name. Long names get narrower letters, not smaller ones, so that each can be read
 * from a music stand. Only the longest, of seven letters or more, are smaller as well.
 */
export const ChordName = ({ children: name, list = false, className = '' }: Props) => (
  <span className={`font-heading leading-none whitespace-nowrap ${className}`}>
    <span
      style={{
        fontWeight: list ? 850 : 900,
        fontStretch: `${list ? 130 : chordWidth(name)}%`,
        fontSize: !list && name.length > 6 ? '0.8em' : undefined,
      }}
    >
      {name}
    </span>
  </span>
);
