/**
 * How far each fret wire is from the nut. Frets get narrower along the neck, as on a real
 * guitar: each one is a semitone, which shortens the string by the same proportion.
 */
export function fretWires(frets: number, length: number, end = 0.957): number[] {
  const part = (fret: number) => 1 - 2 ** (-fret / 12);
  return Array.from({ length: frets }, (_, i) => (length * end * part(i + 1)) / part(frets));
}
