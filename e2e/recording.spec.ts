import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { recordSounds } from './sounds.ts';
import { setUp } from './setUp.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const join = async (page: Page, instrument = 'guitar') => {
  await page.addInitScript(
    (value) => localStorage.setItem('learnmusic:preferences', JSON.stringify({ instrument: value })),
    instrument,
  );
  await page.goto('/songs/yellow');
  await setUp.open(page);
  await page.getByRole('button', { name: 'Play with the recording' }).click();
};
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });

/** Presses a button evenly, timed inside the page so that a slow test machine changes little. */
const tapEvenly = (page: Page, name: string, times: number, gap: number) =>
  button(page, new RegExp(`^${name}`)).evaluate(
    async (element, [count, wait]) => {
      const first = performance.now() + 50;
      for (let i = 0; i < count!; i++) {
        while (performance.now() < first + i * wait!) await new Promise((done) => setTimeout(done, 4));
        element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
        (element as HTMLElement).click();
      }
    },
    [times, gap],
  );

test('a student taps the speed, starts on the first beat and taps again, with no sound', async ({ page }) => {
  await recordSounds(page);
  await join(page);
  await expect(button(page, 'Start')).toBeDisabled();
  await expect(button(page, /^Tap the beat/)).toBeFocused();

  await tapEvenly(page, 'Tap the beat', 2, 500);
  await expect(page.getByText('Keep tapping: 2 more.')).toBeVisible();
  await page.waitForTimeout(2100); // A break, so the count starts again.
  await tapEvenly(page, 'Tap the beat', 8, 500);
  await expect(button(page, /Speed 1(1[6-9]|2[0-4])$/)).toBeVisible();

  await button(page, 'Start').click();
  await expect(page.getByText('Next: D', { exact: true })).toBeAttached();
  await expect(page.getByText('Next: C', { exact: true })).toBeAttached({ timeout: 5000 });
  // Soon after a bar begins, so the chart goes back to the start of it.
  await button(page, 'Back in time').click();
  await expect(page.getByText('Next: C', { exact: true })).toBeAttached();

  await button(page, 'Stop').click();
  await expect(button(page, /^Tap the beat/)).toBeFocused();
  await expect(button(page, 'Start')).toBeEnabled();
  expect(await page.evaluate(() => window.started.length)).toBe(0);
});

test('it works by keyboard, and leaving goes back to practice at the same speed', async ({ page }) => {
  await join(page);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
  }
  await expect(button(page, /Speed \d+$/)).toBeVisible();
  const speed = /\d+$/.exec((await button(page, /Speed \d+$/).textContent())!)![0];
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press('Space');
  await expect(button(page, 'Back in time')).toBeVisible();

  await button(page, 'Leave the recording').click();
  await expect(button(page, 'Play')).toBeFocused();
  await expect(page.getByRole('status', { name: 'Speed' })).toContainText(speed);
  await button(page, 'Play').click();
  await expect(button(page, 'Pause')).toBeVisible();
});

test('the recording opens on its own site, and only songs that have one offer it', async ({ page }) => {
  await join(page);
  const link = page.getByRole('link', { name: /^Open the recording/ });
  await expect(link).toHaveAttribute('href', /^https:\/\/www\.youtube\.com\/watch/);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noreferrer');

  await page.goto('/songs/morning-road');
  await setUp.open(page);
  await expect(button(page, 'Play with the recording')).toHaveCount(0);
});

test('the key is the one of the recording, or it says what to do', async ({ page }) => {
  await join(page, 'piano');
  await setUp.open(page);
  await expect(page.getByText('transpose button to −1')).toBeVisible();
  await expect(setUp.choice(page, 'Drums')).toHaveCount(0);
  await setUp.close(page);

  await page.addInitScript(() => localStorage.setItem('learnmusic:preferences', '{"instrument":"guitar"}'));
  await page.goto('/songs/yellow');
  await setUp.open(page);
  await setUp.choice(page, 'Key it sounds in').selectOption({ label: 'C major' });
  await button(page, 'Play with the recording').click();
  await setUp.open(page);
  await expect(setUp.choice(page, 'Key it sounds in')).toHaveValue('0');
});

for (const viewport of [
  { width: 360, height: 640 },
  { width: 360, height: 740 },
  { width: 568, height: 320 },
  { width: 734, height: 343 },
]) {
  test(`everything fits at ${viewport.width} by ${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    for (const instrument of ['guitar', 'piano']) {
      await join(page, instrument);
      for (const part of [
        page.getByRole('group', { name: 'Play with the recording' }),
        page.getByRole('heading', { level: 1 }),
        page.locator('.player-now > *'),
      ]) {
        await expect(part).toBeInViewport({ ratio: 0.99 });
      }
      const chord = (await page.locator('.player-now > *').boundingBox())!;
      const controls = (await page.locator('.player-controls').boundingBox())!;
      expect(chord.y + chord.height).toBeLessThanOrEqual(controls.y + 1);
      if (viewport.width > viewport.height || viewport.height > 700) {
        await expect(page.getByRole('img', { name: /^Chords in order/ })).toBeInViewport({ ratio: 0.99 });
      }
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations).toEqual([]);
    }
  });
}
