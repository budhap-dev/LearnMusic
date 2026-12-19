import { expect, test, type Page } from '@playwright/test';
import { transposeChords } from '../src/music/chords.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const open = async (page: Page, id: string, instrument: 'guitar' | 'piano') => {
  await page.addInitScript(
    (value) => localStorage.setItem('learnmusic:preferences', JSON.stringify({ instrument: value })),
    instrument,
  );
  await page.goto(`/songs/${id}`);
};

const timeline = (page: Page) => page.getByRole('img', { name: /^Chords in order/ });

test('guitar starts with the easy shapes and follows the key and capo', async ({ page }) => {
  await open(page, 'yellow', 'guitar');
  await expect(timeline(page)).toHaveAccessibleName('Chords in order: G, D, C');
  await expect(page.getByText('Capo on fret 4')).toBeVisible();

  // The same shapes one fret higher sound one semitone higher.
  await page.getByRole('combobox', { name: 'Key it sounds in' }).selectOption({ label: 'C major' });
  await page.getByRole('combobox', { name: 'Capo' }).selectOption({ label: 'Fret 5' });
  await expect(timeline(page)).toHaveAccessibleName('Chords in order: G, D, C');
  await page.getByRole('combobox', { name: 'Capo' }).selectOption({ label: 'Fret 3' });
  await expect(timeline(page)).toHaveAccessibleName('Chords in order: A, E, D');
});

test('every key can be chosen on guitar and piano', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const [instrument, label] of [
    ['guitar', 'Key it sounds in'],
    ['piano', 'Key to play in'],
  ] as const) {
    await open(page, 'photograph', instrument);
    const keys = page.getByRole('combobox', { name: label });
    for (let i = 0; i < 12; i++) {
      await keys.selectOption({ index: i });
      await expect(timeline(page)).toBeVisible();
    }
  }
  expect(errors).toEqual([]);
});

test('easier shapes can be turned off', async ({ page }) => {
  await open(page, 'photograph', 'guitar');
  await expect(timeline(page)).toHaveAccessibleName('Chords in order: D, Bm7, A, G');
  await page.getByRole('checkbox', { name: 'Use easier chord shapes' }).uncheck();
  await expect(timeline(page)).toHaveAccessibleName('Chords in order: D, Bm, A, G');
});

test('piano starts in the easy key and says how to match the recording', async ({ page }) => {
  await open(page, 'yellow', 'piano');
  const easy = transposeChords(['B', 'F#', 'E'], 'B major', 1);
  await expect(timeline(page)).toHaveAccessibleName(`Chords in order: ${easy.join(', ')}`);
  await expect(page.getByText('transpose button to −1')).toBeVisible();
  await page.getByRole('combobox', { name: 'Key to play in' }).selectOption({ label: 'B major (the song)' });
  await expect(page.getByText('This matches the key of the recording.')).toBeVisible();
});

test('the next chord is shown, and changing an option keeps the speed', async ({ page }) => {
  await open(page, 'yellow', 'guitar');
  await expect(page.getByText('Next: D')).toBeVisible();
  const speed = page.getByRole('status', { name: 'Speed' });
  await expect(speed).toContainText('70');
  await page.getByRole('button', { name: 'Faster' }).click();
  await page.getByRole('combobox', { name: 'Rhythm' }).selectOption({ label: 'Down and up' });
  await expect(speed).toContainText('75');

  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByText('Next: C', { exact: true })).toBeVisible({ timeout: 15_000 });
});

test('space on a list of choices does not start the music', async ({ page }) => {
  await open(page, 'yellow', 'guitar');
  await page.getByRole('combobox', { name: 'Rhythm' }).press('Space');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});
