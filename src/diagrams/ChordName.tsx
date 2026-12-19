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
