import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { guitarShapes } from '../src/generated/content.ts';
import { shapeNotes } from '../src/music/guitar.ts';
import { frequency } from '../src/music/notes.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

/** Replaces the microphone with strings that `window.pluck` plays, over a quiet hum. */
const fakeGuitar = (page: Page) =>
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

const pluck = (page: Page, notes: string[], seconds = 0.9) =>
  page.evaluate(
    ([pitches, long]) =>
      (window as unknown as { pluck: (pitches: number[], seconds: number) => void }).pluck(pitches, long),
    [notes.map(frequency), seconds] as const,
  );
const strum = (page: Page, chord: string) => pluck(page, shapeNotes(guitarShapes.find((shape) => shape.chord === chord)!.frets));
const says = (page: Page) => page.getByRole('status');
const start = async (page: Page) => {
  await fakeGuitar(page);
  await page.goto('/lab/listening');
  await page.getByRole('button', { name: 'Start the trial' }).click();
  await expect(says(page)).toHaveText('Play it now.');
};

test('it hears notes and chords, counts them, and gives the numbers to send', async ({ page }) => {
  test.setTimeout(60_000);
  await start(page);
  await pluck(page, ['E2']);
  await expect(says(page)).toHaveText('Checked for E: matched. Play it now.');
  await expect(page.getByText('Single notes, 2 of 24')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  // A knock is not a note.
  await page.waitForTimeout(1200);
  await pluck(page, ['A2'], 0.02);
  await page.waitForTimeout(1200);
  await expect(page.getByText('Single notes, 2 of 24')).toBeVisible();

  // The wrong string, and then the same prompt again.
  await pluck(page, ['D3']);
  await expect(says(page)).toHaveText('Checked for A: try again. Play it now.');
  await page.getByRole('button', { name: 'Do the last one again' }).click();
  await expect(page.getByText('Single notes, 2 of 24')).toBeVisible();
  await page.waitForTimeout(1200);
  await pluck(page, ['A2']);
  await expect(says(page)).toHaveText('Checked for A: matched. Play it now.');

  while (!(await page.getByText('Chords, 1 of 16').isVisible())) await page.getByRole('button', { name: 'Skip' }).click();
  await page.waitForTimeout(1200);
  await strum(page, 'Em');
  await expect(says(page)).toHaveText('Checked for Em: matched. Play it now.');

  await page.getByRole('button', { name: 'Stop and see the results' }).click();
  await expect(page.getByText('Recognised: 2 of 2')).toBeVisible();
  await expect(page.getByText('Recognised: 1 of 1')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.map((track) => track.readyState))).toEqual(['ended']);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save to a file' }).click();
  expect((await download).suggestedFilename()).toBe('listening-trial-guitar.txt');
  await page.getByRole('button', { name: 'Carry on' }).click();
  await expect(page.getByText('Chords, 2 of 16')).toBeVisible();
});

test('the trial ends by itself, and the microphone closes', async ({ page }) => {
  await start(page);
  const skip = page.getByRole('button', { name: 'Skip' });
  for (let i = 0; i < 49; i++) await skip.click();
  await expect(page.getByText('Chords with one finger wrong, 10 of 10')).toBeVisible();
  await strum(page, 'Em7');
  await expect(page.getByRole('heading', { name: 'Results so far' })).toBeVisible();
  await expect(page.getByText(/Noticed the wrong finger: \d of 1/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Carry on' })).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks[0]!.readyState)).toBe('ended');
});

test('piano has a trial of its own', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('learnmusic:preferences', '{"instrument":"piano"}'));
  await start(page);
  await expect(page.getByRole('img', { name: 'Keys to press: C' })).toBeVisible();
  await pluck(page, ['C4']);
  await expect(says(page)).toHaveText('Checked for C: matched. Play it now.');
});
