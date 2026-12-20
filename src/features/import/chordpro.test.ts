import { describe, expect, it } from 'vitest';
import { toChart } from './chart.ts';
import { readChordPro } from './chordpro.ts';

// Every song here was made up for these tests.

const song = `# A remark for the writer
{title: The Test Song}
{st: Nobody}
{key: G}
{tempo: 92}
{time: 3/4}
{start_of_verse}
[G]Testing a [D/F#]line of [Em]words
[N.C.]Nothing here, [*softly] then [CM7]more
{end_of_verse}

{soc}
[C]Round and [G]round
{eoc}
{sov}
[G]Another [D]line
{eov}
{chorus}
{sot}
e|--0--[x]--|
{eot}
{c: Outro, twice}
[G]
`;

describe('readChordPro', () => {
  it('reads the title, the parts and the chords', () => {
    const sheet = readChordPro(song);
    expect(sheet).toMatchObject({ title: 'The Test Song', artist: 'Nobody', key: 'G', tempo: 92, time: '3/4', unknown: [] });
    expect(sheet.sections).toEqual([
      { label: 'Verse 1', chords: ['G', 'D/F#', 'Em', 'Cmaj7'] },
      { label: 'Chorus', chords: ['C', 'G'] },
      { label: 'Verse 2', chords: ['G', 'D'] },
      { label: 'Chorus', chords: ['C', 'G'] },
      { label: 'Outro, twice', chords: ['G'] },
    ]);
  });

  it('keeps each chord with its words, and leaves out tab and remarks', () => {
    const { lines } = readChordPro(song);
    expect(lines[1]!.parts).toEqual([
      { chord: 'G', text: 'Testing a ' },
      { chord: 'D/F#', text: 'line of ' },
      { chord: 'Em', text: 'words' },
    ]);
    const all = JSON.stringify(lines);
    for (const hidden of ['remark', 'e|--', 'softly']) expect(all).not.toContain(hidden);
  });

  it('reads Windows line ends, meta, labels, grids and files with no parts', () => {
    expect(readChordPro('{meta: title Hello}\r\n{start_of_verse: label="Verse 9"}\r\n[A]la\r\n')).toMatchObject({
      title: 'Hello',
      sections: [{ label: 'Verse 9', chords: ['A'] }],
    });
    expect(readChordPro('{sog}\n|| Am . . . | F . C . |\n{eog}').sections).toEqual([{ label: 'Part', chords: ['Am', 'F', 'C'] }]);
    expect(readChordPro('[D]one [A]two').sections).toEqual([{ label: 'Part', chords: ['D', 'A'] }]);
  });

  it('says which chords it cannot read, and stops at a second song', () => {
    const sheet = readChordPro('[H7]x [G]y [H7]z\n{ns}\n[C]other');
    expect(sheet).toMatchObject({ unknown: ['H7'], moreSongs: true, sections: [{ label: 'Part', chords: ['G'] }] });
  });

  it('refuses a file with no chords, or with far too many', () => {
    expect(() => readChordPro('Only words')).toThrow('found no chords');
    expect(() => readChordPro('[G]a'.repeat(501))).toThrow('too long');
  });
});

describe('toChart', () => {
  const chart = (text: string) => toChart(readChordPro(text), 'Test');

  it('takes the chords as shapes when there is a capo, and stores how they sound', () => {
    const { song: made, lines } = chart('{key: G}\n{capo: 2}\n[G]a [D]b');
    expect(made).toMatchObject({
      key: 'A major',
      guitar: { capo: 2, shapesKey: 'G major' },
      piano: { easyKey: 'C major', keyboardTranspose: -3 },
      progressions: { 'part-0': ['A', 'E'] },
      sections: [{ progression: 'part-0', bars: 2 }],
    });
    expect(lines[0]!.parts.map(({ chord }) => chord)).toEqual(['A', 'E']);
  });

  it('suggests a capo only when the shapes need one', () => {
    expect(chart('[G]a [C]b [D]c').song.guitar.capo).toBe(0);
    const flats = chart('{key: Eb}\n[Eb]a [Ab]b [Bb]c');
    expect(flats.song.guitar.capo).toBeGreaterThan(0);
    expect(flats.remarks.join()).toContain('suggests a capo');
  });

  it('accepts a chord that has no picture anywhere', () => {
    expect(chart('[G]a [Bdim7]b [C]c').song.progressions).toEqual({ 'part-0': ['G', 'Bdim7', 'C'] });
  });

  it('says what the file leaves out', () => {
    const { song: made, remarks } = chart('{time: 12/8}\n{tempo: fast}\n[Am]a [G]b [Am]c');
    expect(made).toMatchObject({ key: 'A minor', bpm: null, timeSignature: '4/4' });
    expect(remarks.join(' ')).toMatch(/one bar.*worked out A minor.*cannot count 12\/8/);
  });

  it('gives a piano key that the player offers, in every key', () => {
    for (const key of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B', 'Cm', 'F#m', 'Bbm']) {
      const { keyboardTranspose } = chart(`{key: ${key}}\n[C]a`).song.piano;
      expect(keyboardTranspose).toBeGreaterThanOrEqual(-5);
      expect(keyboardTranspose).toBeLessThanOrEqual(6);
    }
  });
});
