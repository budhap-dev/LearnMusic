import { useLayoutEffect, useRef, type RefObject } from 'react';
import { CHANGE, copy, leave, type Ghost } from '../../app/ghost.ts';
import { isMotionReduced } from '../../storage/useReducedMotion.ts';

/** Where a stage starts on the screen, and how long it is, along the neck or the keys. */
interface Span {
  start: number;
  size: number;
}

interface Left {
  page: 'stage' | 'course';
  instrument: string;
  sideways: boolean;
  picture: Ghost;
  /** The stages that the picture showed, by their number. */
  spans: Map<number, Span>;
  at: number;
}

/** The picture of the page that was just left. */
let left: Left | undefined;

/** Moves a neck so that `from` on it lies where `to` is on the other one, at the same height. */
function fit(rect: DOMRect, other: DOMRect, from: Span, to: Span, sideways: boolean) {
  const origin = sideways ? rect.left : rect.top;
  const scale = to.size / from.size;
  const move = to.start - origin - (from.start - origin) * scale;
  return sideways
    ? `translate(${move}px, ${other.top - rect.top}px) scale(${scale}, 1)`
    : `translate(${other.left - rect.left}px, ${move}px) scale(1, ${scale})`;
}

const REST = 'translate(0px, 0px) scale(1, 1)';

interface Props {
  page: Left['page'];
  instrument: string;
  sideways: boolean;
  /** The neck or the keys. */
  picture: RefObject<HTMLElement | null>;
  /** The names beside them. Each child is a stage on the page of the course, and a step on the page of a stage. */
  names: RefObject<HTMLElement | null>;
  /** The number of the stage, on the page of one stage. */
  stage?: number;
  /** Set once the picture is drawn. */
  ready: boolean;
}

/**
 * Between one stage and the whole course, the neck shrinks or grows so that the stage stays the
 * same piece of neck. Both pages take their real places at once, and only `transform` and
 * `opacity` move, so a tap always works.
 */
export function useZoom({ page, instrument, sideways, picture, names, stage, ready }: Props) {
  const spans = () => {
    const span = (element: Element): Span => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return sideways ? { start: x, size: width } : { start: y, size: height };
    };
    const list = names.current;
    if (!list) return new Map<number, Span>();
    if (stage !== undefined) return new Map([[stage, span(list)]]);
    return new Map(Array.from(list.children, (child, i) => [i + 1, span(child)]));
  };

  // Before this page goes, remember what it looked like.
  const remember = useRef<() => void>(undefined);
  useLayoutEffect(() => {
    remember.current = () => {
      if (!picture.current || isMotionReduced()) return;
      left = { page, instrument, sideways, picture: copy(picture.current), spans: spans(), at: performance.now() };
    };
  });
  useLayoutEffect(() => () => remember.current?.(), []);

  useLayoutEffect(() => {
    if (!ready || !left) return;
    const before = left;
    left = undefined;
    const fresh = performance.now() - before.at < 500;
    if (!fresh || before.page === page || before.instrument !== instrument || before.sideways !== sideways) return;
    if (isMotionReduced() || typeof picture.current?.animate !== 'function') return;

    // The page may still scroll to its place, so wait until just before it is painted.
    const frame = requestAnimationFrame(() => {
      const now = picture.current;
      if (!now) return;
      now.closest('.animate-page-enter')?.getAnimations().forEach((animation) => animation.cancel());
      const here = spans();
      const number = stage ?? [...before.spans.keys()][0]!;
      const [from, to] = [before.spans.get(number), here.get(number)];
      if (!from || !to || from.size === 0 || to.size === 0) return;
      // The stretched neck must not cover the heading, or make the page wider.
      const box = now.parentElement!;
      const edge = box.getBoundingClientRect().top;
      const side = sideways ? 'overflowX' : 'overflowY';
      box.style[side] = 'clip';
      const unclip = () => (box.style[side] = '');
      now.style.transformOrigin = '0 0';
      const [old, place] = [before.picture.rect, now.getBoundingClientRect()];
      const growing = now.animate(
        [
          { transform: fit(place, old, to, from, sideways), opacity: 0 },
          { transform: REST, opacity: 1 },
        ],
        CHANGE,
      );
      growing.finished.then(unclip, unclip);
      names.current?.animate([{ opacity: 0 }, { opacity: 1 }], CHANGE);
      before.picture.node.style.transformOrigin = '0 0';
      leave(
        before.picture,
        [
          { transform: REST, opacity: 1 },
          { transform: fit(old, place, from, to, sideways), opacity: 0 },
        ],
        sideways ? '' : `inset(${Math.max(0, edge)}px 0 0)`,
      );
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  }, [ready]);
}
