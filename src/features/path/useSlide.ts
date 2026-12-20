import { useLayoutEffect, useRef, type RefObject } from 'react';

interface Place {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Slides frets, keys and names to their new places when a lesson opens.
 *
 * Everything takes its new place at once. Each element with `data-slide` then moves there
 * from where it was, with `transform` only, so a tap always meets the real layout. Those with
 * `data-stretch` change size on the way, and new ones fade in.
 */
export function useSlide(box: RefObject<HTMLElement | null>, open: string, sizes: readonly number[], still: boolean) {
  const places = useRef(new Map<string, Place>());
  const last = useRef({ open, sizes });
  const moving = useRef(false);
  const animations = useRef(new WeakMap<Element, Animation>());

  useLayoutEffect(() => {
    const parent = box.current;
    if (!parent) return;
    // The names move first. The picture follows once their sizes are known.
    if (last.current.open !== open) moving.current = true;
    const measured = last.current.sizes !== sizes;

    const origin = parent.getBoundingClientRect();
    const measure = (element: Element): Place => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x: x - origin.x, y: y - origin.y, width, height };
    };

    const next = new Map<string, Place>();
    for (const element of parent.querySelectorAll<HTMLElement | SVGElement>('[data-slide]')) {
      const name = element.dataset.slide!;
      const before = places.current.get(name);
      const running = animations.current.get(element);
      const busy = running?.playState === 'running';
      if (busy && !moving.current) {
        if (before) next.set(name, before);
        continue;
      }
      // Seen: where it is on the screen, part-way through an earlier move.
      const seen = measure(element);
      const fading = busy && running.id === 'fade';
      if (busy && !fading) running.cancel();
      const place = busy && !fading ? measure(element) : seen;
      next.set(name, place);
      if (!moving.current || still || fading || typeof element.animate !== 'function') continue;

      const options = { duration: 260, easing: 'cubic-bezier(0.2, 0, 0, 1)' };
      if (!before) {
        if (places.current.size > 0) {
          animations.current.set(element, element.animate([{ opacity: 0 }, { opacity: 1 }], { ...options, id: 'fade' }));
        }
        continue;
      }

      let from: string;
      if ('stretch' in element.dataset && place.width > 0 && place.height > 0) {
        const wide = (before.width * seen.width) / place.width ** 2;
        const high = (before.height * seen.height) / place.height ** 2;
        const x = before.x + seen.x - 2 * place.x;
        const y = before.y + seen.y - 2 * place.y;
        if (Math.abs(x) + Math.abs(y) < 0.5 && Math.abs(wide - 1) + Math.abs(high - 1) < 0.01) continue;
        from = `translate(${x}px, ${y}px) scale(${wide}, ${high})`;
      } else {
        const middle = (p: Place) => ({ x: p.x + p.width / 2, y: p.y + p.height / 2 });
        const [a, b, c] = [middle(before), middle(seen), middle(place)];
        const x = a.x + b.x - 2 * c.x;
        const y = a.y + b.y - 2 * c.y;
        if (Math.abs(x) + Math.abs(y) < 0.5) continue;
        from = `translate(${x}px, ${y}px)`;
      }
      const to = from.includes('scale') ? 'translate(0px, 0px) scale(1, 1)' : 'translate(0px, 0px)';
      animations.current.set(element, element.animate([{ transform: from }, { transform: to }], options));
    }

    places.current = next;
    last.current = { open, sizes };
    if (measured) moving.current = false;
  });
}
