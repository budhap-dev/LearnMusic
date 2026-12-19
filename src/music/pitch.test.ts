import { describe, expect, it } from 'vitest';
import { pluckedString } from '../audio/tones.ts';
import { openString } from './guitar.ts';
import { frequency } from './notes.ts';
import { centsFrom, detectPitch, nearestString } from './pitch.ts';

const SIZE = 4096;
const strings = [6, 5, 4, 3, 2, 1];

/** A moment of a plucked string, as a microphone would hear it. */
const hear = (hertz: number, rate: number, seconds: number, change: (sample: number, i: number) => number = (s) => s) => {
  const start = Math.floor(seconds * rate);
  return pluckedString(hertz, rate, seconds + 0.2).slice(start, start + SIZE).map(change);
};

/** Noise that is the same every time. */
const hiss = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
};

describe('detectPitch', () => {
  it.each(strings)('finds string %i, in tune or not, early or late in the note', (string) => {
    for (const rate of [44100, 48000]) {
      for (const cents of [-60, -8, 0, 8, 60]) {
        const target = frequency(openString(string)) * 2 ** (cents / 1200);
        for (const seconds of [0.1, 0.6, 1.5]) {
          const heard = detectPitch(hear(target, rate, seconds), rate);
          expect(heard, `${cents} cents at ${seconds} s`).not.toBeNull();
          expect(Math.abs(centsFrom(heard!, target)), `${cents} cents at ${seconds} s`).toBeLessThan(3);
        }
      }
    }
  });

  it('copes with a little noise and a quiet microphone', () => {
    for (const string of strings) {
      const target = frequency(openString(string));
      const heard = detectPitch(hear(target, 48000, 0.3, (s, i) => s * 0.1 + hiss(i) * 0.002), 48000);
      expect(Math.abs(centsFrom(heard!, target)), `string ${string}`).toBeLessThan(4);
    }
  });

  it('finds a low string on a small microphone that hardly hears the lowest tone', () => {
    const rate = 48000;
    const levels = [0.05, 1, 0.7, 0.5, 0.3];
    const samples = new Float32Array(SIZE).map((_, i) =>
      levels.reduce((sum, level, n) => sum + 0.2 * level * Math.sin((2 * Math.PI * 82.41 * (n + 1) * i) / rate), 0),
    );
    expect(Math.abs(centsFrom(detectPitch(samples, rate)!, 82.41))).toBeLessThan(3);
  });

  it('says nothing about silence or noise', () => {
    expect(detectPitch(new Float32Array(SIZE), 48000)).toBeNull();
    expect(detectPitch(new Float32Array(SIZE).map((_, i) => hiss(i)), 48000)).toBeNull();
  });
});

it('chooses the nearest string', () => {
  for (const string of strings) {
    const target = frequency(openString(string));
    for (const cents of [-150, 0, 150]) expect(nearestString(target * 2 ** (cents / 1200))).toBe(string);
  }
});
