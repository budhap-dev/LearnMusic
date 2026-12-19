interface Shape {
  /** Closed shapes. */
  body?: string;
  /** Open lines. */
  line?: string;
  /** Detail inside the body. */
  cut?: string;
  /** Filled, such as the play triangle. */
  full?: boolean;
}

const dot = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0z`;

const shapes = {
  home: { body: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z', cut: 'M9.5 20v-5.5h5V20' },
  path: { body: dot(6, 19, 2) + dot(18, 5, 2), line: 'M8 19h7.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H16' },
  songs: { body: dot(6.5, 17.5, 2.5) + dot(17.5, 15.5, 2.5), line: 'M9 17.5V6l11-2v11.5' },
  tools: { body: 'M9 3h6l4 18H5z', cut: 'M6.5 15.5h11M12 15.5l4-8' },
  settings: { body: dot(15, 7, 3) + dot(9, 17, 3), line: 'M4 7h8M18 7h2M4 17h2M12 17h8' },
  guitar: {
    body: 'M13 8.2c-1.5-.6-3.2-.2-4 1-.6.9-1.2 1.2-2.3 1.4C3.5 11.1 2 14 3 17c.6 2 2 3.4 4 4 3 1 5.9-.5 6.4-3.7.2-1.1.5-1.7 1.4-2.3 1.2-.8 1.6-2.5 1-4z',
    cut: dot(9.3, 14.7, 1.6),
    line: 'M13 11l6.5-6.5M18 3l3 3',
  },
  piano: {
    body: 'M4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11A1.5 1.5 0 0 1 4.5 5z',
    cut: 'M9 5v14M15 5v14M8 5.5v6h2v-6M14 5.5v6h2v-6',
  },
  play: { body: 'M7 4l13 8-13 8z', full: true },
  pause: { body: 'M6 4h4v16H6zM14 4h4v16h-4z', full: true },
  close: { line: 'M6 6l12 12M18 6L6 18' },
  check: { line: 'M5 13l5 5 9-11' },
  star: { body: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z', full: true },
  sound: { body: 'M4 9.5v5h3.5l5 4v-13l-5 4z', line: 'M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11' },
  microphone: {
    body: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z',
    line: 'M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6',
  },
  next: { line: 'M5 12h14M13 6l6 6-6 6' },
  back: { line: 'M19 12H5M11 6l-6 6 6 6' },
  save: { line: 'M12 4v11M7 10.5l5 5 5-5M5 20h14' },
  open: { line: 'M12 16V5M7 9.5l5-5 5 5M5 20h14' },
  again: { line: 'M5 12a7 7 0 1 0 2.5-5.4M5 3.5v4.5h4.5' },
  chords: { body: 'M5 5h14v15H5z', cut: 'M9.7 5v15M14.3 5v15M5 10h14M5 15h14' },
} satisfies Record<string, Shape>;

export type IconName = keyof typeof shapes;

interface Props {
  name: IconName;
  className?: string;
}

/** Decorative only: every icon sits next to a text label, or inside a control that has one. */
export function Icon({ name, className = 'size-6' }: Props) {
  const { body, line, cut, full }: Shape = shapes[name];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill={full ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      overflow="visible"
    >
      {[body, line, cut].map((d) => d && <path key={d} d={d} />)}
    </svg>
  );
}
