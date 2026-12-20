import { useCallback, useEffect, useRef, useState } from 'react';

/** Something that is on for a moment and then goes by itself. For decoration, never for musical time. */
export function useMoment(length: number) {
  const [on, setOn] = useState(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const start = useCallback(() => {
    window.clearTimeout(timer.current);
    setOn(true);
    timer.current = window.setTimeout(() => setOn(false), length);
  }, [length]);
  return [on, start] as const;
}
