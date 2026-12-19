import type { GuitarShape, PianoVoicing } from '../content/schema.ts';
import { invert, parseChord } from '../src/music/chords.ts';
import { shapeNotes } from '../src/music/guitar.ts';
import { chroma, midi } from '../src/music/notes.ts';

// Checks that a schema cannot make: does the data agree with music theory?
// Each returns a list of problems in plain words.

const sameNotes = (a: string[], b: string[]) => {
  const set = (notes: string[]) => [...new Set(notes.map(chroma))].sort((x, y) => x - y).join();
  return set(a) === set(b);
};

export function checkGuitarShape({ chord, frets, fingers, barre }: GuitarShape): string[] {
  const problems: string[] = [];
  const { notes, bass } = parseChord(chord);
  const sounding = shapeNotes(frets);

  if (!sameNotes(sounding, notes)) {
    problems.push(`${chord}: sounds ${sounding.join(' ')}, but needs ${notes.join(' ')}`);
  }
  if (!sounding[0] || chroma(sounding[0]) !== chroma(bass)) {
    problems.push(`${chord}: the lowest string must sound ${bass}`);
  }

  const placed = new Set<number>();
  frets.forEach((fret, index) => {
    const string = 6 - index;
    const finger = fingers[index] ?? 0;
    const pressed = fret !== 'x' && fret > 0;
    if (pressed !== finger > 0) {
      problems.push(`${chord}: string ${string} needs a finger only where a fret is pressed`);
    }
    const underBarre = barre && fret === barre.fret && string <= barre.from && string >= barre.to;
    if (finger > 0 && placed.has(finger) && !underBarre) {
      problems.push(`${chord}: finger ${finger} is in two places`);
    }
    if (finger > 0) placed.add(finger);
  });
  return problems;
}

export function checkPianoVoicing(voicing: PianoVoicing): string[] {
  const { chord, hand, notes, fingers, inversion } = voicing;
  const problems: string[] = [];
  const expected = invert(chord, inversion);
  if (notes.map(chroma).join() !== expected.map(chroma).join()) {
    problems.push(`${chord}: notes must be ${expected.join(' ')} for inversion ${inversion}`);
  }
  const rising = (numbers: number[]) => numbers.every((n, i) => i === 0 || n > numbers[i - 1]!);
  if (!rising(notes.map(midi))) problems.push(`${chord}: notes must go from low to high`);
  if (fingers.length !== notes.length) problems.push(`${chord}: every note needs a finger`);
  if (!rising(hand === 'right' ? fingers : [...fingers].reverse())) {
    problems.push(`${chord}: fingers cross over`);
  }
  return problems;
}

export function checkUnique(names: string[], what: string): string[] {
  const repeated = names.filter((name, index) => names.indexOf(name) !== index);
  return repeated.map((name) => `${what} "${name}" appears twice`);
}
