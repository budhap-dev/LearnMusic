import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Tune } from '../../../content/schema.ts';
import type { Instrument } from '../../storage/preferences.ts';
import type { Hands } from '../player/melody.ts';
import type { Engraving } from './engrave.ts';
import { ticksPerBeat, toTex } from './tex.ts';

/** How far from the left the current note sits, when the score is longer than the screen. */
const NOW = 120;

interface Props {
  tune: Tune;
  songKey: string;
  timeSignature: string;
  instrument: Instrument;
  bars?: [number, number];
  /** On piano, the hands being played. The highlight follows their staves. */
  hands?: Hands;
  /** Where the music is now, from the first bar shown. Null when stopped. */
  beat: number | null;
  description: string;
  /** Shown if the score cannot be loaded, such as without a connection. */
  fallback: ReactNode;
}

/** The written music on one line, sliding so that the note to play stays in view. */
export function ScoreStrip({
  tune,
  songKey,
  timeSignature,
  instrument,
  bars,
  hands = 'right',
  beat,
  description,
  fallback,
}: Props) {
  const page = useRef<HTMLDivElement>(null);
  const [engraving, setEngraving] = useState<Engraving | 'failed' | null>(null);
  const [from, to] = bars ?? [1, undefined];

  useEffect(() => {
    let gone = false;
    let drawn: Engraving | undefined;
    const tex = toTex({ tune, songKey, timeSignature, instrument });
    const options = {
      tab: instrument === 'guitar',
      ticksPerBeat: ticksPerBeat(timeSignature),
      bars: to === undefined ? undefined : ([from, to] as [number, number]),
      // The left hand has the bass staff, below the melody.
      staves: !tune.left || hands === 'right' ? [0] : hands === 'left' ? [1] : [0, 1],
    };
    import('./engrave.ts')
      .then(({ engrave }) => (gone ? undefined : engrave(page.current!, tex, options)))
      .then((result) => {
        drawn = result;
        if (gone) result?.remove();
        else if (result) setEngraving(result);
      })
      .catch(() => {
        if (!gone) setEngraving('failed');
      });
    return () => {
      gone = true;
      drawn?.remove();
      setEngraving(null);
    };
  }, [tune, songKey, timeSignature, instrument, from, to, hands]);

  const offset = (from - 1) * tune.beatsPerBar;
  const at = Math.max(0, beat ?? 0) + offset + 1e-6;
  const places = engraving && engraving !== 'failed' ? engraving.places : [];
  const index = places.findLastIndex((place) => place.beat <= at);
  const now = places[index];
  const next = places[index + 1];
  const playing = beat !== null && beat >= 0;
  const sounding = playing ? now?.classNames.join(' ') : undefined;

  // The current note is drawn by alphaTab, so React cannot set its class.
  useEffect(() => {
    if (!sounding) return;
    const marked = sounding.split(' ').flatMap((name) => [...page.current!.getElementsByClassName(name)]);
    marked.forEach((element) => element.classList.add('now'));
    return () => marked.forEach((element) => element.classList.remove('now'));
  }, [sounding]);

  if (engraving === 'failed') return fallback;

  // Slides to keep the note near the left, but never past either end of the score.
  let slide = 'none';
  if (engraving) {
    const here = now ?? places[0]!;
    const part = next && now ? (at - now.beat) / (next.beat - now.beat) : 0;
    const x = here.x + part * ((next?.x ?? here.x) - here.x);
    const end = `min(0px, 100cqw - ${engraving.width + 16}px)`;
    slide = `translateX(clamp(${end}, ${NOW - x}px, 0px))`;
  }

  return (
    <div
      role="img"
      aria-label={description}
      aria-busy={!engraving}
      className="score @container relative min-h-48 overflow-hidden ground rounded-none short:min-h-0"
    >
      {!engraving && <p className="absolute inset-0 grid place-items-center text-muted">Loading the score…</p>}
      <div className="relative w-max min-w-full" style={{ transform: slide }}>
        {playing && now && (
          <div
            className="absolute inset-y-2 left-0 w-8 rounded-lg border-3 border-on-now bg-now"
            style={{ transform: `translateX(${now.x - 16}px)` }}
          />
        )}
        <div ref={page} className="relative" />
      </div>
    </div>
  );
}
