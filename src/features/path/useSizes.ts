import { useLayoutEffect, useRef, useState } from 'react';

/**
 * The size of each child of an element, so that frets and keys can be drawn to match.
 * Measured before the browser paints, and again when the text or the screen changes.
 */
export function useSizes<T extends HTMLElement>(axis: 'width' | 'height', key: string) {
  const ref = useRef<T>(null);
  const [sizes, setSizes] = useState<readonly number[]>([]);

  useLayoutEffect(() => {
    const children = Array.from(ref.current?.children ?? []);
    const measure = () => {
      const next = children.map((child) => child.getBoundingClientRect()[axis]);
      setSizes((now) => (now.length === next.length && now.every((size, i) => size === next[i]) ? now : next));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    children.forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [axis, key]);

  return { ref, sizes, total: sizes.reduce((sum, size) => sum + size, 0) };
}
