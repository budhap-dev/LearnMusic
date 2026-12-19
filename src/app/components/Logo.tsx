import { useId } from 'react';

/** A guitar pick with piano keys cut out of it. public/icon.svg and public/favicon.svg use the same shape. */
export function Logo({ className }: { className?: string }) {
  const keys = useId();
  return (
    <svg aria-hidden="true" viewBox="4 3 56 59" className={className}>
      <mask id={keys}>
        <path fill="white" d="M0 0h64v64H0z" />
        <path d="M18-4h10v35h-10zM36-4h10v35h-10zM21.75 28h2.5v36h-2.5zM39.75 28h2.5v36h-2.5z" />
      </mask>
      <path
        mask={`url(#${keys})`}
        fill="currentColor"
        d="M32 61C25 61 5 33 5 18C5 8 17 4 32 4S59 8 59 18C59 33 39 61 32 61Z"
      />
    </svg>
  );
}
