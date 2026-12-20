import AxeBuilder from '@axe-core/playwright';
import { readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

test('search, filter and clear', async ({ page }) => {
  await page.goto('/songs');
  const card = page.getByRole('link', { name: /Ode to Joy/ });
  await expect(card).toBeVisible();

  await page.getByRole('button', { name: 'Search songs' }).click();
  await expect(page.getByRole('searchbox', { name: 'Song or artist' })).toBeFocused();
  await page.getByRole('searchbox', { name: 'Song or artist' }).fill('beethoven');
  await expect(card).toBeVisible();
  await page.getByRole('combobox', { name: 'Stage' }).selectOption('5');
  await expect(card).toBeHidden();
  await page.getByRole('button', { name: 'Show every song' }).click();
  await expect(card).toBeVisible();

  // Closing the search never leaves songs hidden.
  await page.getByRole('searchbox', { name: 'Song or artist' }).fill('nothing like this');
  await expect(card).toBeHidden();
  await page.getByRole('button', { name: 'Close search' }).click();
  await expect(card).toBeVisible();
});

test('finishing the lesson a song needs makes it ready', async ({ page }) => {
  await page.goto('/songs/ode-to-joy');
  await page.getByRole('link', { name: 'Notes on strings 1 and 2' }).click();
  await expect(page.getByRole('button', { name: 'Next' })).toBeVisible();
  const finish = page.getByRole('button', { name: 'Finish' });
  while (!(await finish.isVisible())) {
    const before = await heading(page).textContent();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(heading(page)).not.toHaveText(before!);
  }
  await finish.click();
  await expect(page.getByRole('status')).toHaveText('Stage 1 of 5. One of seven done.');

  await page.goto('/songs');
  const ready = page.getByRole('region', { name: 'Ready to play 1 song' });
  await expect(ready.getByRole('link', { name: /Ode to Joy.*Not checked yet/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Yellow.*G, still to learn.*D, still to learn/ })).toBeVisible();
});

test('each group is easy to read, with the search open', async ({ page }, info) => {
  await page.emulateMedia({ colorScheme: info.project.name === 'phone' ? 'dark' : 'light' });
  await page.goto('/settings');
  // Enough for a song in each group, with solid and dashed chords.
  const progress = ['guitar-1-06', 'guitar-2-02'].map((lessonId) => ({ lessonId, completedAt: '2026-12-01T10:00:00.000Z' }));
  await page.locator('input[type=file]').setInputFiles({
    name: 'progress.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ app: 'LearnMusic', version: 1, progress })),
  });
  await expect(page.getByRole('status')).toContainText('Added');
  await page.goto('/songs');
  for (const name of [/^Ready to play/, /^One or two things/, /^Further along/]) {
    await expect(page.getByRole('region', { name })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Search songs' }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

// Every song, so a new one is checked without changing this file.
for (const id of readdirSync('content/songs').map((name) => name.replace('.json', ''))) {
  test(`${id} is accessible and fits the screen for both instruments`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: info.project.name === 'phone' ? 'light' : 'dark' });
    for (const instrument of ['guitar', 'piano']) {
      await page.addInitScript(
        (value) => localStorage.setItem('learnmusic:preferences', JSON.stringify({ instrument: value })),
        instrument,
      );
      await page.goto(`/songs/${id}`);
      await expect(heading(page)).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(0);
    }
  });
}
