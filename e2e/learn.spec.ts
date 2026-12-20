import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

async function open(page: Page, path: string, { done = [], ...preferences }: { done?: string[]; instrument?: string; guitarHand?: string } = {}) {
  await page.goto('/settings');
  await page.evaluate((value) => localStorage.setItem('learnmusic:preferences', JSON.stringify(value)), preferences);
  if (done.length > 0) {
    const progress = done.map((lessonId) => ({ lessonId, completedAt: '2026-12-01T10:00:00.000Z' }));
    await page.locator('input[type=file]').setInputFiles({
      name: 'progress.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ app: 'LearnMusic', version: 1, progress })),
    });
    await expect(page.getByRole('status')).toContainText('Added');
  }
  await page.goto(path);
  await expect(heading(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** The lessons of the stage, in order. Each is the size of its fret or key. */
const steps = (page: Page) => page.locator('main ol').last().locator('> li');

const courses = [
  { instrument: 'guitar', stages: 5, first: 'Meet your guitar', second: 'Hold it comfortably', later: 'Tune up' },
  { instrument: 'piano', stages: 2, first: 'Sit and shape your hands', second: 'Find C', later: 'Number your fingers' },
];

for (const { instrument, stages, first, second, later } of courses) {
  test(`${instrument}: start, carry on, repeat and look ahead`, async ({ page }) => {
    await open(page, '/', { instrument });
    await expect(page.getByRole('status')).toHaveText('Stage 1 of 5. None of seven done.');
    await expect(page.getByRole('link', { name: `Start: ${first}` })).toBeVisible();

    await open(page, '/', { instrument, done: [`${instrument}-1-01`] });
    await expect(page.getByRole('status')).toHaveText('Stage 1 of 5. One of seven done.');
    await expect(page.getByRole('link', { name: `Carry on: ${second}` })).toBeVisible();

    await page.getByRole('button', { name: `${first} done` }).click();
    await expect(page.getByRole('link', { name: `Play it again: ${first}` })).toBeVisible();
    // With another lesson open, the next one says so in words.
    await expect(page.getByRole('button', { name: `${second} Next` })).toBeVisible();

    await page.getByRole('button', { name: later }).click();
    await page.getByRole('link', { name: `Look ahead: ${later}` }).click();
    await expect(page).toHaveURL(new RegExp(`/learn/${instrument}-1-0\\d$`));
  });

  test(`${instrument}: every lesson opens, and fits the screen`, async ({ page }) => {
    test.slow();
    for (let stage = 1; stage <= stages; stage += 1) {
      await open(page, `/stages/${stage}`, { instrument });
      for (const step of await steps(page).all()) {
        const button = step.getByRole('button');
        if ((await button.count()) > 0) await button.click();
        await expect(page.locator('main a.btn-primary')).toHaveCount(1);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, (await step.textContent()) ?? '').toBeLessThanOrEqual(0);
      }
    }
  });
}

test('a fret opens by keyboard, and its button takes the focus', async ({ page }) => {
  await open(page, '/');
  await page.getByRole('button', { name: 'Tune up' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: 'Look ahead: Tune up' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/learn\/guitar-1-03$/);
});

for (const guitarHand of ['right', 'left']) {
  test(`each note sits beside the name of its lesson, ${guitarHand}-handed`, async ({ page }) => {
    const done = Array.from({ length: 6 }, (_, i) => `guitar-1-0${i + 1}`);
    await open(page, '/', { guitarHand, done });
    const sideways = page.viewportSize()!.width >= 1024;
    for (const [i, id] of done.entries()) {
      const note = (await page.locator(`[data-done="${id}"]`).boundingBox())!;
      const step = (await steps(page).nth(i).boundingBox())!;
      const apart = sideways
        ? note.x + note.width / 2 - (step.x + step.width / 2)
        : note.y + note.height / 2 - (step.y + step.height / 2);
      expect(Math.abs(apart), id).toBeLessThan(12);
    }
  });
}

test('closing a lesson goes back to its own stage', async ({ page }) => {
  await open(page, '/stages/3');
  await page.getByRole('link', { name: 'Look ahead: Down strums' }).click();
  await page.getByRole('link', { name: 'Close and go to Learn' }).click();
  await expect(heading(page)).toHaveText('First songs');
  await expect(page).toHaveURL(/\/stages\/3$/);
});

test('links from before the redesign still work', async ({ page }) => {
  await page.goto('/path');
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(heading(page)).toHaveText('First sounds');
  await page.goto('/path#stage-3');
  await expect(page).toHaveURL(/\/stages\/3$/);
  await expect(heading(page)).toHaveText('First songs');
});

test('a stage that is not written yet says so', async ({ page }) => {
  await open(page, '/stages/3', { instrument: 'piano' });
  await expect(page.getByText('Coming later')).toBeVisible();
  await page.getByRole('link', { name: 'All stages' }).click();
  await page.getByRole('link', { name: /First chords/ }).click();
  await expect(page).toHaveURL(/\/stages\/2$/);
});
