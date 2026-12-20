export interface StringPlace {
  string: number;
  /** Where the string lies, measured across the neck. */
  across: number;
}

/** The strings a finger passes on its way from one place to another, in that order. */
export function stringsPassed(places: readonly StringPlace[], from: number, to: number): number[] {
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  return places
    .filter(({ across }) => across > low && across <= high)
    .sort((a, b) => (a.across - b.across) * (to - from))
    .map(({ string }) => string);
}

export const nearestString = (places: readonly StringPlace[], at: number) =>
  places.reduce((best, place) => (Math.abs(place.across - at) < Math.abs(best.across - at) ? place : best)).string;
