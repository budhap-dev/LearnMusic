import { describe, expect, it } from 'vitest';
import {
  chordInWords,
  chordsWithKeyboardTranspose,
  invert,
  parseChord,
  shapesWithCapo,
  transposeChords,
  transposeKey,
} from './chords.ts';
import { chroma } from './notes.ts';

describe('parseChord', () => {
  it.each([
    ['C', ['C', 'E', 'G']],
    ['Am', ['A', 'C', 'E']],
    ['F#', ['F#', 'A#', 'C#']],
    ['Bb', ['Bb', 'D', 'F']],
    ['Ebm', ['Eb', 'Gb', 'Bb']],
    ['Bm7', ['B', 'D', 'F#', 'A']],
  ])('reads %s', (symbol, notes) => expect(parseChord(symbol).notes).toEqual(notes));

  it('reads slash chords', () => {
    expect(parseChord('D/F#')).toEqual({
      root: 'D',
      quality: 'major',
      bass: 'F#',
      notes: ['D', 'F#', 'A'],
    });
  });

  it.each(['H', '', 'N.C.'])('rejects "%s"', (symbol) =>
    expect(() => parseChord(symbol)).toThrow(),
  );

  it('says chords in words', () => {
    expect(chordInWords('Em')).toBe('E minor');
    expect(chordInWords('D/F#')).toBe('D major over F#');
  });
});

describe('invert', () => {
  it('moves the lowest note to the top', () => {
    expect(invert('C', 0)).toEqual(['C', 'E', 'G']);
    expect(invert('C', 1)).toEqual(['E', 'G', 'C']);
    expect(invert('C', 2)).toEqual(['G', 'C', 'E']);
  });

  it('rejects an inversion the chord does not have', () => {
    expect(() => invert('C', 3)).toThrow();
    expect(invert('Bm7', 3)).toEqual(['A', 'B', 'D', 'F#']);
  });
});

describe('transposing', () => {
  it('names the new key the usual way', () => {
    expect(transposeKey('E major', -2)).toBe('D major');
    expect(transposeKey('B major', 4)).toBe('Eb major');
    expect(transposeKey('A minor', -1)).toBe('G# minor');
    expect(transposeKey('C major', 12)).toBe('C major');
  });

  it('spells chords to suit the new key', () => {
    expect(transposeChords(['C', 'F', 'G', 'Am'], 'C major', 3)).toEqual(['Eb', 'Ab', 'Bb', 'Cm']);
    expect(transposeChords(['C', 'F', 'G', 'Am'], 'C major', 4)).toEqual(['E', 'A', 'B', 'C#m']);
    expect(transposeChords(['C', 'F', 'G'], 'C major', 6)).toEqual(['F#', 'B', 'C#']);
  });

  it('sounds the same after going up and back down', () => {
    const sound = (symbols: string[]) =>
      symbols.map(parseChord).map(({ bass, notes }) => [bass, ...notes].map(chroma));
    const chords = ['G', 'D/F#', 'Em7', 'C'];
    for (let semitones = 0; semitones < 12; semitones++) {
      const up = transposeChords(chords, 'G major', semitones);
      const key = transposeKey('G major', semitones);
      expect(sound(transposeChords(up, key, -semitones))).toEqual(sound(chords));
    }
  });

  it('rejects a key it cannot read', () => {
    expect(() => transposeChords(['C'], 'C', 2)).toThrow();
  });
});

// The three songs listed in docs/SONG_CONTENT.md.
describe('capo and keyboard transpose examples', () => {
  it('Yellow', () => {
    const sounding = ['B', 'F#', 'E'];
    expect(shapesWithCapo(sounding, 'B major', 4)).toEqual(['G', 'D', 'C']);
    expect(chordsWithKeyboardTranspose(sounding, 'B major', -1)).toEqual(['C', 'G', 'F']);
  });

  it('Thinking Out Loud', () => {
    const sounding = ['D', 'D/F#', 'G', 'A'];
    expect(shapesWithCapo(sounding, 'D major', 0)).toEqual(sounding);
    expect(chordsWithKeyboardTranspose(sounding, 'D major', 2)).toEqual(['C', 'C/E', 'F', 'G']);
  });

  it('Photograph', () => {
    const sounding = ['E', 'C#m', 'B', 'A'];
    expect(shapesWithCapo(sounding, 'E major', 2)).toEqual(['D', 'Bm', 'A', 'G']);
    expect(chordsWithKeyboardTranspose(sounding, 'E major', 4)).toEqual(['C', 'Am', 'G', 'F']);
  });
});
