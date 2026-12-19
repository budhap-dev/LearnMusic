import { useId, type ReactNode } from 'react';
import { usePreferences, type Palette } from '../../storage/preferences.ts';

interface Shape {
  /** Closed shapes, which a theme may fill. */
  body?: string;
  /** Open lines. */
  line?: string;
  /** Detail on top of the body. A filled icon cuts it out. */
  cut?: string;
  /** Always filled, such as the play triangle. */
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
  sun: {
    body: dot(12, 12, 4),
    line: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4',
  },
  moon: { body: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z' },
  device: {
    body: 'M5 4h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z',
    line: 'M9 20h6M12 16v4',
  },
  chords: { body: 'M5 5h14v15H5z', cut: 'M9.7 5v15M14.3 5v15M5 10h14M5 15h14' },
} satisfies Record<string, Shape>;

export type IconName = keyof typeof shapes;

const Lines = ({ shape, width, ...rest }: { shape: Shape; width: number; transform?: string; opacity?: number }) => (
  <g fill="none" strokeWidth={width} {...rest}>
    {shape.body && <path d={shape.body} />}
    {shape.line && <path d={shape.line} />}
    {shape.cut && <path d={shape.cut} />}
  </g>
);

/** Each theme draws the same shapes in its own way. */
const styles: Record<Palette, (shape: Shape, id: string) => ReactNode> = {
  // Solid and round, with the detail cut out.
  sunset: (shape, id) => (
    <>
      {shape.cut && (
        <mask id={id}>
          <path fill="white" stroke="none" d="M0 0h24v24H0z" />
          <path stroke="black" strokeWidth="1.5" fill="none" d={shape.cut} />
        </mask>
      )}
      {shape.body && (
        <path d={shape.body} fill="currentColor" strokeWidth="1.5" mask={shape.cut && `url(#${id})`} />
      )}
      {shape.line && <path d={shape.line} strokeWidth="2.4" />}
    </>
  ),
  // Thin double lines, like a neon tube and its reflection.
  neon: (shape) => (
    <>
      <Lines shape={shape} width={1.5} transform="translate(1.5 1.5)" opacity={0.45} />
      <Lines shape={shape} width={1.6} />
    </>
  ),
  // Thick lines over a tint that is slightly out of place, like old printing.
  lounge: (shape) => (
    <>
      {shape.body && (
        <path d={shape.body} fill="currentColor" stroke="none" opacity="0.35" transform="translate(1.8 1.6)" />
      )}
      <Lines shape={shape} width={2.3} />
    </>
  ),
  // Drawn twice by hand.
  campfire: (shape) => (
    <>
      <Lines shape={shape} width={1.5} transform="rotate(-3 12 12)" />
      <Lines shape={shape} width={1.3} transform="rotate(3.5 12 12) translate(0.4 0.3)" opacity={0.7} />
    </>
  ),
  // Fine lines with a soft fill and a small flower.
  blossom: (shape) => (
    <>
      {shape.body && <path d={shape.body} fill="currentColor" stroke="none" opacity="0.22" />}
      <Lines shape={shape} width={1.6} />
      {shape.body && !shape.full && (
        <g fill="currentColor" stroke="none" transform="translate(20 20)">
          {[0, 72, 144, 216, 288].map((turn) => (
            <ellipse key={turn} cy="-2" rx="1.2" ry="1.7" transform={`rotate(${turn})`} />
          ))}
        </g>
      )}
    </>
  ),
};

interface Props {
  name: IconName;
  className?: string;
  /** For showing a theme other than the one in use. */
  palette?: Palette;
}

/** Decorative only: every icon sits next to a text label, or inside a control that has one. */
export function Icon({ name, className = 'size-6', palette }: Props) {
  const id = useId();
  const current = usePreferences().palette;
  const style = palette ?? current;
  const shape: Shape = shapes[name];
  const sharp = style === 'neon';
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeLinecap={sharp ? 'butt' : 'round'}
      strokeLinejoin={sharp ? 'miter' : 'round'}
      overflow="visible"
    >
      {shape.full ? <path d={shape.body} fill="currentColor" strokeWidth={sharp ? 0 : 2} /> : styles[style](shape, id)}
    </svg>
  );
}
