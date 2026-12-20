import type { GuitarShape, PianoVoicing } from '../../content/schema.ts';
import { chordInWords } from '../music/chords.ts';
import { pitchClass } from '../music/notes.ts';

const fingerNames = ['', 'index', 'middle', 'ring', 'little'];

/** "E minor: middle finger on string 5, fret 2; ... Play strings 6 to 1." */
export function describeShape({ chord, name, frets, fingers, barre }: GuitarShape): string {
  const parts: string[] = [];
  if (barre) {
    parts.push(`index finger flat across strings ${barre.from} to ${barre.to}, fret ${barre.fret}`);
  }
  frets.forEach((fret, index) => {
    const finger = fingers[index] ?? 0;
    if (fret === 'x' || finger === 0 || (barre && fret === barre.fret)) return;
    parts.push(`${fingerNames[finger]} finger on string ${6 - index}, fret ${fret}`);
  });
  const muted = frets.flatMap((fret, index) => (fret === 'x' ? [6 - index] : []));
  const silent =
    muted.length === 0
      ? 'Play all six strings.'
      : `Do not play ${muted.length === 1 ? 'string' : 'strings'} ${muted.join(' and ')}.`;
  return `${name ? `${name}, ` : ''}${chordInWords(chord)}: ${parts.join('; ')}. ${silent}`;
}

/** "Right hand: C with finger 1, E with finger 3, G with finger 5." */
export function describeVoicing({
  hand,
  notes,
  fingers,
}: Pick<PianoVoicing, 'hand' | 'notes'> & { fingers: readonly number[] }): string {
  const keys = notes.map((note, i) => pitchClass(note) + (fingers[i] ? ` with finger ${fingers[i]}` : ''));
  return `${hand === 'left' ? 'Left' : 'Right'} hand: ${keys.join(', ')}.`;
}
