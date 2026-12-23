import { describe, expect, it } from 'vitest';
import type { ChordChart } from '../../../content/schema.ts';
import { guitarShapes } from '../../generated/content.ts';
import { songs } from '../../generated/songs.ts';
import { hasShape, isBarre } from '../chords.ts';
import { brokenEvents, eventsFor, pickingEvents, rhythm, withCapo, withQuietBars } from '../player/rhythm.ts';
import { capoChoices, guitarShapesFor, missingWithoutCapo, sectionsOf, suggestCapo } from './arrange.ts';

// An invented chart.
const song: ChordChart = {
  id: 'test',
  title: 'Test',
  artist: 'Nobody',
  kind: 'chord-chart',
  status: 'draft',
  toVerify: ['all'],
  key: 'E major',
  timeSignature: '4/4',
  bpm: null,
  links: { recording: null, sheetMusic: null },
  guitar: {
    stage: 4,
    capo: 2,
    shapesKey: 'D major',
    requires: ['chord:D'],
    easier: { Bm: 'Bm7' },
  },
  piano: { stage: 3, easyKey: 'C major', keyboardTranspose: 4, requires: ['chord:C'] },
  progressions: { main: ['E', 'C#m', 'B', 'A'] },
  sections: [],
  rights: { basis: 'chords-and-structure-only' },
};
const all = song.progressions.main!;
const has = (chord: string) => guitarShapes.some((shape) => shape.chord === chord);

describe('sectionsOf', () => {
  it('loops the chords when the structure is not confirmed', () => {
    expect(sectionsOf(song)).toEqual([{ label: 'Practice loop', chords: all }]);
  });

  it('repeats a progression to fill a section', () => {
    const sections = [{ label: 'Verse', progression: 'main', bars: 6 }];
    expect(sectionsOf({ ...song, sections })[0]!.chords).toEqual([...all, 'E', 'C#m']);
  });
});

describe('guitar shapes', () => {
  it('uses the full or the easier shapes', () => {
    expect(guitarShapesFor(song, all, { shift: 0, capo: 2, easy: false }, has)).toEqual(['D', 'Bm', 'A', 'G']);
    expect(guitarShapesFor(song, all, { shift: 0, capo: 2, easy: true }, has)).toEqual(['D', 'Bm7', 'A', 'G']);
  });

  it('falls back to the easier shape when there is no diagram for the full one', () => {
    const noBm = (chord: string) => chord !== 'Bm' && has(chord);
    expect(guitarShapesFor(song, all, { shift: 0, capo: 2, easy: false }, noBm)).toContain('Bm7');
  });

  it('offers only capo positions with a diagram for every chord', () => {
    const noCsharp = (chord: string) => chord !== 'C#m' && has(chord);
    expect(capoChoices(song, 0, true, noCsharp)).toContain(2);
    expect(capoChoices(song, 0, true, noCsharp)).not.toContain(0);
    expect(missingWithoutCapo(song, 0, true, noCsharp)).toEqual(['C#m']);
    expect(missingWithoutCapo(song, 0, true, has)).toEqual([]);
  });

  it('suggests the capo the song has, and in another key the fret with the fewest barre chords', () => {
    const known = { hasShape, isBarre };
    expect(suggestCapo(song, 0, true, known)).toBe(2);
    for (let shift = -6; shift <= 5; shift++) {
      const fret = suggestCapo(song, shift, true, known)!;
      const barres = (capo: number) =>
        guitarShapesFor(song, all, { shift, capo, easy: true }, hasShape)!.filter(isBarre).length;
      const choices = capoChoices(song, shift, true, hasShape).filter((capo) => capo > 0);
      expect(barres(fret), `shift ${shift}`).toBe(Math.min(...choices.map(barres)));
    }
    expect(suggestCapo(song, 0, true, { hasShape: () => false, isBarre })).toBeUndefined();
  });

  it('can show every song with and without a capo, in its own key', () => {
    for (const chart of songs) {
      if (chart.kind !== 'chord-chart') continue;
      expect(missingWithoutCapo(chart, 0, true, hasShape), chart.id).toEqual([]);
      expect(suggestCapo(chart, 0, true, { hasShape, isBarre }), chart.id).toBeGreaterThan(0);
    }
  });

  it('finds at least one capo position in every key', () => {
    for (let shift = -6; shift <= 5; shift++) {
      expect(capoChoices(song, shift, true, has), `shift ${shift}`).not.toEqual([]);
    }
  });

  it('can use small F in place of the barre chord in any song', () => {
    const shapes = (easy: boolean) =>
      guitarShapesFor(song, ['E'], { shift: 1, capo: 0, easy }, (chord) => ['F', 'Small F'].includes(chord));
    expect(shapes(true)).toEqual(['Small F']);
    expect(shapes(false)).toEqual(['F']);
  });

  it('sounds higher with a capo', () => expect(withCapo(['E2', 'B3'], 2)).toEqual(['F#2', 'C#4']));
});

describe('rhythm', () => {
  it('fits three beats as well as four', () => {
    expect(rhythm('hold', 3)).toEqual(['down', null, null]);
    expect(rhythm('beats', 3)).toHaveLength(3);
    expect(rhythm('eighths', 3)).toEqual(['down', 'up', 'down', 'up', 'down', 'up']);
  });

  it('marks muted, loud and soft strums, which all go down', () => {
    const touches = (id: 'muted' | 'accents', beats: number) =>
      eventsFor([{ notes: ['C4'] }], rhythm(id, beats), beats, true).map(({ strum, touch }) => [strum, touch]);
    expect(touches('muted', 4)).toEqual([['down', undefined], ['down', 'mute'], ['down', undefined], ['down', 'mute']]);
    expect(touches('accents', 3)).toEqual([['down', 'loud'], ['down', 'soft'], ['down', 'soft']]);
  });

  it('fills a bar in any metre', () => {
    for (const beats of [3, 4, 6]) {
      for (const id of ['hold', 'beats', 'eighths', 'down-up', 'folk', 'long-short', 'muted', 'accents'] as const) {
        const events = eventsFor([{ notes: ['C4'] }, { notes: ['G4'] }], rhythm(id, beats), beats, true);
        const end = events.at(-1)!;
        expect(end.beat + end.length).toBe(beats * 2);
        // No gaps and no overlaps.
        events.slice(1).forEach((event, i) => expect(event.beat).toBe(events[i]!.beat + events[i]!.length));
      }
    }
  });

  it('plays only up strums, half a beat late, between the beats', () => {
    const events = eventsFor([{ notes: ['C4'] }], rhythm('offbeat', 4), 4, true);
    expect(events.map(({ beat }) => beat)).toEqual([0.5, 1.5, 2.5, 3.5]);
    expect(events.every(({ strum }) => strum === 'up')).toBe(true);
  });

  it('lets picked notes ring until the chord changes', () => {
    const c = { frets: ['x', 3, 2, 0, 1, 0] as (number | 'x')[] };
    const events = pickingEvents([c, c], 'pick', 4, 0);
    expect(events.map(({ notes }) => notes.join()).slice(0, 4)).toEqual(['C3', 'G3', 'C4', 'E4']);
    expect(events.map(({ ring }) => ring)).toEqual([false, true, true, true, false, true, true, true]);
    expect(pickingEvents([c], 'pick', 4, 2)[0]!.notes).toEqual(['D3']);
  });

  it('takes the sound out of quiet bars', () => {
    const bars = [{ notes: ['C4'] }, { notes: ['G4'] }, { notes: ['C4'] }];
    const events = withQuietBars(eventsFor(bars, rhythm('beats', 4), 4, true), [2], 4);
    expect(events.filter(({ beat }) => beat >= 4 && beat < 8)).toEqual([{ beat: 4, length: 4, notes: [] }]);
    expect(events).toHaveLength(9);
  });

  it('adds the bass note below the chord', () => {
    expect(eventsFor([{ notes: ['C4', 'E4'], bass: 'C3' }], rhythm('hold', 4), 4, false)).toEqual([
      { beat: 0, length: 4, notes: ['C3', 'C4', 'E4'] },
    ]);
  });
});

describe('brokenEvents', () => {
  it('plays low, middle, high, middle on the half beats, with the bass first', () => {
    const events = brokenEvents([{ notes: ['C4', 'E4', 'G4'], bass: 'C3' }], 4);
    expect(events.map(({ notes }) => notes.join('+'))).toEqual(['C3+C4', 'E4', 'G4', 'E4', 'C4', 'E4', 'G4', 'E4']);
    expect(events.map(({ beat }) => beat)).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]);
    // Each chord rings on, and the next one stops it.
    expect(events.map(({ ring }) => ring)).toEqual([false, true, true, true, true, true, true, true]);
  });

  it('fits three beats in a bar', () => {
    const events = brokenEvents([{ notes: ['A4', 'C5', 'E5'] }, { notes: ['F4', 'A4', 'C5'] }], 3);
    expect(events).toHaveLength(12);
    expect(events[6]).toMatchObject({ beat: 3, notes: ['F4'], ring: false });
  });
});
