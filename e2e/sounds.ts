import type { Page } from '@playwright/test';

declare global {
  interface Window {
    started: { at: number; length: number }[];
  }
}

/** Notes every sound given to the audio clock, and when it will be heard. Call it before opening a page. */
export const recordSounds = (page: Page) =>
  page.addInitScript(() => {
    window.started = [];
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with its own `this` below
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when = 0, ...rest) {
      window.started.push({ at: when, length: this.buffer?.duration ?? 0 });
      return start.call(this, when, ...rest);
    };
  });

/** When each sound of one length was started. */
export const soundsOf = (page: Page, length: number) =>
  page.evaluate(
    (wanted) => window.started.filter((sound) => Math.abs(sound.length - wanted) < 0.001).map(({ at }) => at),
    length,
  );
