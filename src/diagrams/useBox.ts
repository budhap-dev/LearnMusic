import { useLayoutEffect, useRef, useState } from 'react';

export interface Box {
  width: number;
  height: number;
}

/**
 * The size of an element in pixels, so that a picture can be drawn to fill it. The first
 * value is a guess, and is used where nothing can be measured, such as in tests.
 */
export function useBox<T extends HTMLElement>(guess: Box) {
  const ref = useRef<T>(null);
  const [box, setBox] = useState(guess);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = element;
      if (width > 0) setBox((now) => (now.width === width && now.height === height ? now : { width, height }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, box] as const;
}
