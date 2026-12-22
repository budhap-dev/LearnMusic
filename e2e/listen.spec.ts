import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fakeGuitar, pluck, tracks } from './microphone.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const says = (page: Page) => page.getByRole('group', { name: 'Listening' }).getByRole('status');
const marks = (page: Page) => page.getByRole('list', { name: 'Each note, in order' }).getByRole('listitem');
/** The tab numbers lit at this moment. */
const lit = (page: Page) =>
  page.locator('.score .now text').evaluateAll((all) => all.map((text) => text.textContent).join(''));
/** A string still rings for a moment after it is heard. */
const ringOut = (page: Page) => page.waitForTimeout(1200);

test('the app waits for each note of Ode to Joy, and marks how it went', async ({ page }) => {
  test.setTimeout(60_000);
  await fakeGuitar(page);
  await page.goto('/songs/ode-to-joy');
  await expect(page.getByRole('img', { name: /^Notes in order/ })).toHaveAttribute('aria-busy', 'false');
  await page.getByRole('button', { name: 'Listen as I play' }).click();
  await expect(says(page)).toHaveText('Play E, string 1, open.');
  // Nothing can play the app's own sound while it listens.
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toHaveCount(0);
  await expect(marks(page)).toHaveCount(30);
  await expect(marks(page).first()).toHaveAttribute('aria-current', 'step');
  await expect.poll(() => lit(page)).toContain('0');

  await pluck(page, ['E4']);
  await expect(says(page)).toHaveText('Matched. Now play E, string 1, open.');
  await ringOut(page);
  await pluck(page, ['E4']);
  await expect(says(page)).toHaveText('Matched. Now play F, string 1, fret 1.');
  await expect.poll(() => lit(page)).toContain('1');

  // The wrong note waits on the same one. An octave out is not called wrong.
  await ringOut(page);
  await pluck(page, ['G4']);
  await expect(says(page)).toHaveText('Try again: F, string 1, fret 1.');
  await ringOut(page);
  await pluck(page, ['F3']);
  await expect(says(page)).toHaveText('Not sure. Play F, string 1, fret 1 again, or skip it.');
  await page.getByRole('button', { name: 'Skip this note' }).click();
  await expect(says(page)).toHaveText('Play G, string 1, fret 3.');
  await expect(marks(page).nth(0)).toContainText(', matched');
  await expect(marks(page).nth(1)).toContainText(', matched');
  await expect(marks(page).nth(2)).toContainText(', not sure');
  await expect(marks(page).nth(3)).toHaveAttribute('aria-current', 'step');
  await expect.poll(() => lit(page)).toContain('3');

  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  await page.getByRole('button', { name: 'Stop listening' }).click();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(marks(page)).toHaveCount(0);
  expect(await tracks(page)).toEqual(['ended']);
});

test('the microphone closes at the last note, and can start again', async ({ page }) => {
  await fakeGuitar(page);
  await page.goto('/songs/ode-to-joy');
  await page.getByRole('combobox', { name: 'Practise' }).selectOption({ label: 'Bars 5 to 8' });
  await page.getByRole('button', { name: 'Listen as I play' }).click();
  await expect(says(page)).toHaveText('Play E, string 1, open.');
  await expect(marks(page)).toHaveCount(15);
  for (let i = 0; i < 15; i++) await page.getByRole('button', { name: 'Skip this note' }).click();
  await expect(says(page)).toHaveText('That was the last note. The marks below show how each one went.');
  await expect(marks(page).last()).toContainText(', skipped');
  await expect.poll(() => tracks(page)).toEqual(['ended']);

  await page.getByRole('button', { name: 'Start again' }).click();
  await expect(says(page)).toHaveText('Play E, string 1, open.');
  await expect(marks(page).first()).toContainText(', play this now');
});

test('a student who says no to the microphone can go back to playing', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', 'NotAllowedError'));
  });
  await page.goto('/songs/ode-to-joy');
  await page.getByRole('button', { name: 'Listen as I play' }).click();
  await expect(page.getByRole('alert')).toContainText('could not use the microphone');
  await page.getByRole('button', { name: 'Stop listening' }).click();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});

test('piano has no listening yet', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('learnmusic:preferences', '{"instrument":"piano"}'));
  await page.goto('/songs/ode-to-joy');
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Listen as I play' })).toHaveCount(0);
});
