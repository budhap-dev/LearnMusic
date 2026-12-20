import type { Palette } from '../storage/preferences.ts';
import type { DrawingName } from './drawings.ts';

interface Theme {
  label: string;
  /** Four drawings. The first is the main one, and the sign of the theme. */
  drawings: [DrawingName, DrawingName, DrawingName, DrawingName];
  /** The shape of the marks on the neck, in a box of 24 by 24. */
  inlay: string;
  /** The one small movement of the main drawing behind a page, as a class from index.css. */
  move: string;
}

/** The parts of a theme that are not colours. The colours are in themes.css. */
export const themes: Record<Palette, Theme> = {
  surf: {
    label: 'Surf',
    move: 'animate-rock',
    drawings: ['electric-guitar', 'wave', 'sun', 'swell'],
    inlay: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0z',
  },
  jazz: {
    label: 'Jazz club',
    move: 'animate-sway',
    drawings: ['saxophone', 'trumpet', 'microphone', 'moon'],
    inlay: 'M15 2.5a10 10 0 1 0 6.5 14A8.5 8.5 0 0 1 15 2.5z',
  },
  hall: {
    label: 'Concert hall',
    move: 'animate-lift',
    drawings: ['grand-piano', 'treble-clef', 'metronome', 'staff'],
    inlay: 'M12 1.5L20 12 12 22.5 4 12z',
  },
  synth: {
    label: 'Synthwave',
    move: 'animate-sunrise',
    drawings: ['striped-sun', 'synth', 'level-bars', 'bolt'],
    inlay: 'M14 1.5L5 13.5h5.5L8.5 22.5 19 10h-6z',
  },
  folk: {
    label: 'Campfire',
    move: 'animate-rock',
    drawings: ['acoustic-guitar', 'campfire', 'pines', 'quavers'],
    inlay: 'M3 21C2 9 9 2 21 3C22 15 15 22 3 21zM5 19L15 9',
  },
  vinyl: {
    label: 'Record shop',
    move: 'animate-spin-down',
    drawings: ['record', 'headphones', 'turntable', 'cassette'],
    inlay:
      'M2.5 12a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0-19 0zM8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0z',
  },
};

/** How far a drawing leans, in degrees. The others stand straight. */
export const tilt: Partial<Record<DrawingName, number>> = {
  'electric-guitar': 18,
  'acoustic-guitar': 18,
  saxophone: 8,
  trumpet: -14,
  metronome: -8,
  synth: -10,
  headphones: -10,
  quavers: 10,
  bolt: 12,
  cassette: 12,
};
