import { useEffect, useRef, useState } from 'react';

/** The strings that ring after a touch, and the ones that are lit for a moment. */
export function useStrings() {
  const [ringing, setRinging] = useState<Partial<Record<number, number>>>({});
  const [lit, setLit] = useState<number[]>([]);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const ring = (strings: readonly number[]) => {
    setRinging((now) => ({ ...now, ...Object.fromEntries(strings.map((string) => [string, (now[string] ?? 0) + 1])) }));
    setLit((now) => [...new Set([...now, ...strings])]);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setLit([]), 900);
  };
  return { ringing, lit, ring };
}
