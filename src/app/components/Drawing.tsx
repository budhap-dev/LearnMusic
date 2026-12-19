import { drawings, type DrawingName } from '../drawings.ts';

/** One of the app's own drawings, in the colour of the text around it. Decoration only. */
export function Drawing({ name, className }: { name: DrawingName; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={className}>
      {drawings[name].map(({ d, line, flat, scale }) => (
        <path
          key={d}
          d={d}
          fill={line ? 'none' : 'currentColor'}
          fillRule="evenodd"
          stroke={line ? 'currentColor' : undefined}
          strokeWidth={line}
          strokeLinecap={flat ? undefined : 'round'}
          strokeLinejoin={flat ? undefined : 'round'}
          transform={scale ? `scale(${scale})` : undefined}
        />
      ))}
    </svg>
  );
}
