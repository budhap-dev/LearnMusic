import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

/** Replaces the microphone with a steady note, which `window.play` can change. */
const fakeMicrophone = (page: Page) =>
  page.addInitScript(() => {
    const tracks: MediaStreamTrack[] = [];
    Object.assign(window, { tracks, keep: navigator.mediaDevices });
    navigator.mediaDevices.getUserMedia = () => {
      const context = new AudioContext();
      const note = context.createOscillator();
      const volume = context.createGain();
      const out = context.createMediaStreamDestination();
      note.type = 'triangle';
      volume.gain.value = 0;
      note.connect(volume).connect(out);
      note.start();
      Object.assign(window, {
        play: (hertz: number) => {
          note.frequency.value = hertz;
          volume.gain.value = hertz ? 0.3 : 0;
        },
      });
      tracks.push(...out.stream.getTracks());
      return Promise.resolve(out.stream);
    };
  });

const play = (page: Page, hertz: number) =>
  page.evaluate((value) => (window as unknown as { play: (hertz: number) => void }).play(value), hertz);

test('the tuner says which way to turn the peg, and ticks strings in tune', async ({ page }) => {
  await fakeMicrophone(page);
  await page.goto('/tools');
  await page.getByRole('button', { name: 'Start the tuner' }).click();
  const advice = page.getByRole('status');
  await expect(advice).toHaveText('Listening…');

  await play(page, 107);
  await expect(advice).toHaveText('Too low: tighten the string');
  await expect(page.getByText('String 5', { exact: true }).first()).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  await play(page, 113);
  await expect(advice).toHaveText('Too high: loosen the string');
  await play(page, 110);
  await expect(advice).toContainText('In tune!');
  await expect(page.getByRole('radio', { name: 'String 5, A, in tune' })).toBeVisible();

  // Measured against string 6, the same note is far too high.
  await page.getByRole('radio', { name: 'String 6, E' }).check();
  await expect(advice).toContainText('Far too high');

  await play(page, 0);
  await expect(advice).toHaveText('Listening…');
});

test('the microphone closes when the student stops or leaves', async ({ page }) => {
  await fakeMicrophone(page);
  await page.goto('/tools');
  const states = () =>
    page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.map((track) => track.readyState));

  await page.getByRole('button', { name: 'Start the tuner' }).click();
  await page.getByRole('button', { name: 'Stop listening' }).click();
  await expect(page.getByRole('button', { name: 'Start the tuner' })).toBeVisible();
  expect(await states()).toEqual(['ended']);

  await page.getByRole('button', { name: 'Start the tuner' }).click();
  await expect(page.getByRole('button', { name: 'Stop listening' })).toBeVisible();
  await page.getByRole('link', { name: 'Songs' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Songs');
  expect(await states()).toEqual(['ended', 'ended']);
});

test('a student who says no can still tune by ear', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', 'NotAllowedError'));
  });
  await page.goto('/tools');
  await page.getByRole('button', { name: 'Start the tuner' }).click();
  await expect(page.getByRole('alert')).toContainText('could not use the microphone');
  await expect(page.getByRole('heading', { name: 'Tune by ear' })).toBeVisible();
});
