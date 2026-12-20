import { expect, test, type Page } from '@playwright/test';
import { setUp } from './setUp.ts';

// Each drum sound has its own length, in seconds. See src/audio/tones.ts.
const KICK = 0.3;
const SNARE = 0.2;
const HAT = 0.06;

declare global {
  interface Window {
    started: { at: number; length: number }[];
  }
}

test.beforeEach(async ({ page }) => {
  // Notes every sound given to the audio clock, and when it will be heard.
  await page.addInitScript(() => {
    window.started = [];
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with its own `this` below
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when = 0, ...rest) {
      window.started.push({ at: when, length: this.buffer?.duration ?? 0 });
      return start.call(this, when, ...rest);
    };
  });
});

const times = (page: Page, length: number) =>
  page.evaluate(
    (wanted) => window.started.filter((sound) => Math.abs(sound.length - wanted) < 0.001).map(({ at }) => at),
    length,
  );

const drums = (page: Page) => page.getByRole('combobox', { name: 'Drums' });
const click = (page: Page) => page.getByRole('checkbox', { name: 'Click on each beat' });

test('drums play on the beat, and can change while the music plays', async ({ page }) => {
  await page.goto('/songs/twinkle-twinkle');
  await expect(drums(page)).toHaveValue('none');
  await expect(click(page)).toBeChecked();
  await drums(page).selectOption({ label: 'Busy beat' });
  await expect(click(page)).not.toBeChecked();

  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(async () => (await times(page, HAT)).length, { timeout: 15_000 }).toBeGreaterThanOrEqual(10);

  // At 80 beats a minute, the busy beat has a cymbal every half beat: 0.375 seconds.
  const hats = await times(page, HAT);
  hats.slice(1).forEach((at, i) => expect(at - hats[i]!).toBeCloseTo(0.375, 2));
  // The first kick is on beat 1, and the first snare on beat 2.
  const [kick] = await times(page, KICK);
  const [snare] = await times(page, SNARE);
  expect(kick).toBeCloseTo(hats[0]!, 2);
  expect(snare! - kick!).toBeCloseTo(0.75, 2);

  await drums(page).selectOption({ label: 'No drums' });
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(click(page)).toBeChecked();
  await page.waitForTimeout(500);
  const before = (await times(page, HAT)).length;
  await page.waitForTimeout(1000);
  expect((await times(page, HAT)).length).toBe(before);
});

test('our own songs start with a rhythm and drums, and other songs do not', async ({ page }) => {
  await page.goto('/songs/evening-train');
  await setUp.open(page);
  await expect(setUp.choice(page, 'Rhythm')).toHaveValue('folk');
  await expect(setUp.choice(page, 'Drums')).toHaveValue('busy');
  await page.goto('/songs/yellow');
  await setUp.open(page);
  await expect(setUp.choice(page, 'Rhythm')).toHaveValue('hold');
  await expect(setUp.choice(page, 'Drums')).toHaveValue('none');
});

test('drums do not follow the student into the next song', async ({ page }) => {
  await page.goto('/songs/morning-road');
  await setUp.open(page);
  await expect(setUp.choice(page, 'Drums')).toHaveValue('simple');
  await setUp.close(page);
  await page.getByRole('link', { name: 'Close and go to songs' }).click();
  await page.getByRole('link', { name: /Ode to Joy/ }).click();
  await expect(drums(page)).toHaveValue('none');
  await expect(click(page)).toBeChecked();
});
