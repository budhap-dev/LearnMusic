import type { ReactNode } from 'react';
import { usePreferences, type Palette } from '../../storage/preferences.ts';

const turns = (count: number) => Array.from({ length: count }, (_, i) => (i * 360) / count);

const motifs: Record<Palette, ReactNode> = {
  sunset: (
    <>
      <path d="M9 34a15 15 0 0 1 30 0z" fill="currentColor" />
      <path
        d="M4 41h40M24 6v7M7 14l5 5M41 14l-5 5M2 30h4M42 30h4"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </>
  ),
  neon: (
    <>
      <path d="M6 20v14M15 10v28M24 4v40M33 13v22M42 19v10" fill="none" stroke="currentColor" strokeWidth="4" />
      <path d="M9 23v14M18 13v28M27 7v40M36 16v22M45 22v10" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
    </>
  ),
  lounge: (
    <>
      <circle cx="24" cy="24" r="21" fill="currentColor" />
      <g fill="none" className="stroke-bg" strokeWidth="1.5">
        <circle cx="24" cy="24" r="17" opacity="0.5" />
        <circle cx="24" cy="24" r="13" opacity="0.5" />
      </g>
      <circle cx="24" cy="24" r="8" className="fill-bg" />
      <circle cx="24" cy="24" r="2.5" fill="currentColor" />
    </>
  ),
  campfire: (
    <>
      <path
        d="M25 3c2 8 12 12 12 24a13 13 0 0 1-26 1c0-6 4-8 5-14 4 2 5 5 5 8 4-4 6-11 4-19z"
        fill="currentColor"
      />
      <path d="M24 37a5 5 0 0 1-5-5c0-4 4-5 5-9 2 4 5 5 5 9a5 5 0 0 1-5 5z" className="fill-bg" />
      <path d="M8 45l32-5M8 40l32 5" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  blossom: (
    <>
      {turns(5).map((turn) => (
        <path key={turn} d="M24 24c-9-7-8-17-3-20l3 4 3-4c5 3 6 13-3 20z" transform={`rotate(${turn} 24 24)`} fill="currentColor" />
      ))}
      <circle cx="24" cy="24" r="4" className="fill-bg" />
    </>
  ),
};

/** The small sign of a theme, next to page titles. Decoration only. */
export function Motif({ palette, className }: { palette?: Palette; className?: string }) {
  const current = usePreferences().palette;
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" overflow="visible" className={className}>
      {motifs[palette ?? current]}
    </svg>
  );
}
