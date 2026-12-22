import type { Page } from '@playwright/test';
import { frequency } from '../src/music/notes.ts';

/** Replaces the microphone with strings that `window.pluck` plays, over a quiet hum. */
export const fakeGuitar = (page: Page) =>
  page.addInitScript(() => {
    const tracks: MediaStreamTrack[] = [];
    navigator.mediaDevices.getUserMedia = () => {
      const context = new AudioContext();
      const out = context.createMediaStreamDestination();
      const hum = new OscillatorNode(context, { frequency: 50 });
      hum.connect(new GainNode(context, { gain: 0.0005 })).connect(out);
      hum.start();
      tracks.push(...out.stream.getTracks());
      Object.assign(window, {
        tracks,
        pluck: (pitches: number[], seconds: number) => {
          for (const hertz of pitches) {
            const string = new OscillatorNode(context, { type: 'triangle', frequency: hertz });
            const volume = new GainNode(context, { gain: 0 });
            volume.gain.setValueAtTime(0.12, context.currentTime);
            volume.gain.setTargetAtTime(0, context.currentTime + seconds, 0.03);
            string.connect(volume).connect(out);
            string.start();
            string.stop(context.currentTime + seconds + 0.4);
          }
        },
      });
      return Promise.resolve(out.stream);
    };
  });

/** Plucks strings, with these notes, for so many seconds. */
export const pluck = (page: Page, notes: string[], seconds = 0.9) =>
  page.evaluate(
    ([pitches, long]) =>
      (window as unknown as { pluck: (pitches: number[], seconds: number) => void }).pluck(pitches, long),
    [notes.map(frequency), seconds] as const,
  );

/** The state of each microphone track the page was given. */
export const tracks = (page: Page) =>
  page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.map((track) => track.readyState));
