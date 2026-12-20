import { describe, expect, it } from 'vitest';
import { midi, noteFromMidi } from '../../music/notes.ts';
import { noteAt } from '../../music/guitar.ts';
import { parts } from '../score/parts.ts';
import { arrangeFor, canEngrave, readMusicXml } from './musicxml.ts';
import { note, rest, score } from './testScore.ts';

const notesOf = (text: string) => readMusicXml(text).tune.notes.map((item) => [item.note, item.length]);

describe('readMusicXml', () => {
  it('reads the names, key, speed and notes', () => {
    const melody = readMusicXml(score([note('D4', 2) + note('F#4', 3) + note('G4', 1) + rest(2)], { fifths: 2 }));
    expect(melody).toMatchObject({ title: 'Test Tune', artist: 'Nobody', key: 'D major', timeSignature: '4/4', bpm: 96 });
    expect(melody.tune.notes).toEqual([
      { note: 'D4', length: 1 },
      { note: 'F#4', length: 1.5 },
      { note: 'G4', length: 0.5 },
      { note: null, length: 1 },
    ]);
  });

  it('takes the name of the song and not of the collection', () => {
    const text = score([note('C4', 8)]).replace('</work>', '</work><movement-title>The Song</movement-title>');
    expect(readMusicXml(text).title).toBe('The Song');
  });

  it('counts in the beat of the time signature', () => {
    const melody = readMusicXml(score([note('C4', 3) + note('D4', 1) + note('E4', 2)], { beats: '6', unit: '8' }));
    expect(melody.tune.notes.map(({ length }) => length)).toEqual([3, 1, 2]);
    expect(melody).toMatchObject({ timeSignature: '6/8', bpm: 192 });
  });

  it('puts an upbeat at the end of its bar, and keeps a bar cut in two together', () => {
    const whole = note('C4', 8);
    expect(notesOf(score([note('G4', 2), whole]))).toEqual([[null, 3], ['G4', 1], ['C4', 4]]);
    expect(notesOf(score([whole, note('D4', 6), note('E4', 2), whole]))).toEqual([['C4', 4], ['D4', 3], ['E4', 1], ['C4', 4]]);
    // Any other short bar is filled, so that beat 1 stays beat 1.
    expect(notesOf(score([whole, note('D4', 2), whole]))).toEqual([['C4', 4], ['D4', 1], [null, 3], ['C4', 4]]);
  });

  it('joins tied notes, also over a bar line', () => {
    const stop = '<tie type="stop"/>';
    const text = score([note('C4', 6) + note('D4', 2), note('D4', 2).replace('</note>', `${stop}</note>`) + note('E4', 6)]);
    const { tune, timeSignature } = readMusicXml(text);
    expect(tune.notes.map((item) => item.length)).toEqual([3, 2, 3]);
    expect(canEngrave(tune, timeSignature)).toBe(false);
  });

  it('takes the top line of a chord, of two voices and of the first staff', () => {
    const chord = note('C4', 4) + note('G4', 4, '<chord/>') + note('E4', 4, '<chord/>') + note('A4', 4);
    const back = '<backup><duration>8</duration></backup>';
    const lower = [1, 2, 3, 4].map(() => note('C4', 2)).join('');
    const bass = note('C6', 8).replace('</note>', '<staff>2</staff></note>');
    expect(notesOf(score([chord + back + lower + back + bass]))).toEqual([['G4', 2], ['A4', 2]]);
  });

  it('leaves out grace notes, and reads a part for a transposing instrument as it sounds', () => {
    const grace = note('B4', 0, '<grace/>');
    const more = '<transpose><chromatic>-2</chromatic></transpose>';
    const melody = readMusicXml(score([grace + note('D4', 8)], { fifths: 2, more }));
    expect(melody.key).toBe('C major');
    expect(melody.tune.notes).toEqual([{ note: 'C4', length: 4 }]);
  });

  it('keeps triplets in time', () => {
    const third = note('C4', 2).replace('<duration>2', '<duration>0.6666666667');
    const { tune } = readMusicXml(score([third.repeat(12), note('D4', 8)]));
    const start = tune.notes.slice(0, 12).reduce((sum, { length }) => sum + length, 0);
    expect(start).toBeCloseTo(4, 4);
    expect(tune.notes).toHaveLength(13);
    expect(parts(tune)).toEqual([[1, 2]]);
  });

  it('says what it cannot play', () => {
    const bar = note('C4', 8);
    expect(() => readMusicXml(score([bar], { beats: '12', unit: '8' }))).toThrow('not 12/8');
    const change = '<attributes><time><beats>3</beats><beat-type>4</beat-type></time></attributes>';
    expect(() => readMusicXml(score([bar, change + bar]))).toThrow('changes in bar 2');
    expect(() => readMusicXml(score([bar, bar + bar]))).toThrow('Bar 2 is longer');
    expect(() => readMusicXml(score([rest(8)]))).toThrow('no notes');
    expect(() => readMusicXml('<score-timewise/>')).toThrow('partwise');
    expect(() => readMusicXml('<html><body>Hello</body></html>')).toThrow('cannot read');
    expect(() => readMusicXml('<score-partwise><part>')).toThrow('cannot read');
  });

  it('refuses a file with entities, which could fill the memory', () => {
    const bomb = `<?xml version="1.0"?><!DOCTYPE x [<!ENTITY a "aaaa"><!ENTITY b "&a;&a;">]><score-partwise>&b;</score-partwise>`;
    expect(() => readMusicXml(bomb)).toThrow('cannot read');
  });
});

describe('arrangeFor', () => {
  const tuneOf = (...names: string[]) =>
    readMusicXml(score(names.map((name) => note(name, 8)))).tune;

  it('finds a place for every note on the neck', () => {
    for (let pitch = midi('E2'); pitch <= midi('E5'); pitch++) {
      const { tune, octaves } = arrangeFor(tuneOf(noteFromMidi(pitch)), 'guitar')!;
      const { note: name, guitar } = tune.notes[0]!;
      expect(midi(noteAt(guitar!.string, guitar!.fret))).toBe(midi(name!));
      expect(midi(name!)).toBe(pitch + octaves * 12);
      expect(guitar!.fret).toBeLessThanOrEqual(4);
    }
  });

  it('moves a high tune down, uses higher frets for a wide one, and gives up on a very wide one', () => {
    expect(arrangeFor(tuneOf('C5', 'G5'), 'guitar')!.octaves).toBe(-1);
    const wide = arrangeFor(tuneOf('E2', 'C5'), 'guitar')!;
    expect(wide.octaves).toBe(0);
    expect(wide.tune.notes[1]!.guitar).toEqual({ string: 1, fret: 8 });
    expect(arrangeFor(tuneOf('C2', 'C6'), 'guitar')).toBeNull();
    expect(arrangeFor(tuneOf('C2', 'C6'), 'piano')).not.toBeNull();
  });
});
