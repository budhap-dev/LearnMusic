import { expect, test, type Page } from '@playwright/test';
import { transposeChords } from '../src/music/chords.ts';
import { setUp } from './setUp.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const open = async (page: Page, id: string, instrument: 'guitar' | 'piano') => {
  await page.addInitScript(
    (value) => localStorage.setItem('learnmusic:preferences', JSON.stringify({ instrument: value })),
    instrument,
  );
  await page.goto(`/songs/${id}`);
};

const lane = (page: Page) => page.locator('svg[aria-label^="Chords in order"]');

test('guitar starts with the easy shapes and follows the key and capo', async ({ page }) => {
  await open(page, 'yellow', 'guitar');
  await expect(lane(page)).toHaveAccessibleName('Chords in order: G, D, C');
  await setUp.open(page);
  await expect(setUp.choice(page, 'Capo')).toHaveValue('4');

  // The same shapes one fret higher sound one semitone higher.
  await setUp.choice(page, 'Key it sounds in').selectOption({ label: 'C major' });
  await setUp.choice(page, 'Capo').selectOption({ label: 'Fret 5' });
  await expect(lane(page)).toHaveAccessibleName('Chords in order: G, D, C');
  await setUp.choice(page, 'Capo').selectOption({ label: 'Fret 3' });
  await expect(lane(page)).toHaveAccessibleName('Chords in order: A, E, D');
});

test('every key can be chosen on guitar and piano', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const [instrument, label] of [
    ['guitar', 'Key it sounds in'],
    ['piano', 'Key to play in'],
  ] as const) {
    await open(page, 'photograph', instrument);
    await setUp.open(page);
    const keys = setUp.choice(page, label);
    for (let i = 0; i < 12; i++) {
      await keys.selectOption({ index: i });
      await expect(lane(page)).toBeVisible();
    }
  }
  expect(errors).toEqual([]);
});

test('easier shapes can be turned off', async ({ page }) => {
  await open(page, 'photograph', 'guitar');
  await expect(lane(page)).toHaveAccessibleName('Chords in order: D, Bm7, A, G');
  await setUp.open(page);
  await page.getByRole('checkbox', { name: 'Use easier chord shapes' }).uncheck();
  await expect(lane(page)).toHaveAccessibleName('Chords in order: D, Bm, A, G');
});

test('piano starts in the easy key and says how to match the recording', async ({ page }) => {
  await open(page, 'yellow', 'piano');
  const easy = transposeChords(['B', 'F#', 'E'], 'B major', 1);
  await expect(lane(page)).toHaveAccessibleName(`Chords in order: ${easy.join(', ')}`);
  await setUp.open(page);
  await expect(page.getByText('transpose button to −1')).toBeVisible();
  await setUp.choice(page, 'Key to play in').selectOption({ label: 'B major (the song)' });
  await expect(page.getByText('This matches the key of the recording.')).toBeVisible();
});

test('the next chord is shown, and changing an option keeps the speed', async ({ page }) => {
  await open(page, 'yellow', 'guitar');
  await expect(page.getByText('Next: D')).toBeVisible();
  const speed = page.getByRole('status', { name: 'Speed' });
  await expect(speed).toContainText('70');
  await page.getByRole('button', { name: 'Faster' }).click();
  await setUp.open(page);
  await setUp.choice(page, 'Rhythm').selectOption({ label: 'Down and up' });
  await setUp.close(page);
  await expect(speed).toContainText('75');

  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByText('Next: C', { exact: true })).toBeVisible({ timeout: 15_000 });
});

test('space on a list of choices does not start the music', async ({ page }) => {
  await open(page, 'yellow', 'guitar');
  await setUp.open(page);
  await setUp.choice(page, 'Rhythm').press('Space');
  await page.keyboard.press('Escape');
  if (await page.getByRole('dialog').isVisible()) await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});

test('pressing a part repeats it, and pressing it again plays the whole song', async ({ page }) => {
  await open(page, 'quiet-river', 'guitar');
  const all = (await lane(page).getAttribute('aria-label'))!;
  const outro = page.getByRole('button', { name: 'Outro' });
  await outro.click();
  await expect(outro).toHaveAttribute('aria-pressed', 'true');
  const part = (await lane(page).getAttribute('aria-label'))!;
  expect(all.endsWith(part.replace('Chords in order: ', ''))).toBe(true);
  expect(part.length).toBeLessThan(all.length);
  await outro.click();
  await expect(outro).toHaveAttribute('aria-pressed', 'false');
  await expect(lane(page)).toHaveAccessibleName(all);

  // The arrow keys move from part to part.
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', { name: 'Verse 1' })).toHaveAttribute('aria-pressed', 'true');
});

test('only the neck and the lane use the colour for now', async ({ page }) => {
  await open(page, 'morning-road', 'guitar');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('[data-string][data-lit]').first()).toBeVisible({ timeout: 15_000 });
  const elsewhere = await page.evaluate(() =>
    [...document.querySelectorAll('body *')]
      .filter((element) => !element.closest('.player-stage'))
      .filter((element) => {
        const { color, backgroundColor, fill } = getComputedStyle(element);
        return [color, backgroundColor, fill].includes('rgb(255, 197, 61)');
      })
      .map((element) => element.outerHTML),
  );
  expect(elsewhere).toEqual([]);
});

test('a song says beside its title that nobody has checked it', async ({ page }) => {
  await open(page, 'yellow', 'guitar');
  await page.getByRole('link', { name: 'Not checked yet' }).click();
  await expect(page.locator('#to-check')).toBeInViewport();
});

test('a song fits on a phone, from the title to the Play button', async ({ page }) => {
  for (const instrument of ['guitar', 'piano'] as const) {
    await open(page, 'evening-train', instrument);
    for (const name of [/^Chords in order/, /^(Strumming pattern|Rhythm)/]) {
      await expect(page.getByRole('img', { name })).toBeInViewport({ ratio: 1 });
    }
    const lowest = (await page.locator('.player-stage').boundingBox())!;
    const controls = (await page.locator('.player-controls').boundingBox())!;
    expect(lowest.y + lowest.height).toBeLessThanOrEqual(controls.y + 1);
  }
});

test('on a computer, the choices are also beside the chord', async ({ page }, info) => {
  await open(page, 'yellow', 'guitar');
  const capo = page.getByRole('combobox', { name: 'Capo' });
  if (info.project.name === 'phone') return expect(capo).toHaveCount(0);
  await expect(page.getByRole('switch', { name: 'With capo' })).toBeChecked();
  await capo.selectOption({ label: 'Fret 2' });
  await setUp.open(page);
  await expect(setUp.choice(page, 'Capo')).toHaveValue('2');
});

test('with the capo off, the song keeps its key and shows the shapes for it', async ({ page }) => {
  await open(page, 'yellow', 'guitar');
  const capo = page.getByRole('switch', { name: 'With capo' });
  await expect(capo).toBeChecked();
  await expect(lane(page)).toHaveAccessibleName('Chords in order: G, D, C');
  await capo.click();
  await expect(capo).not.toBeChecked();
  await expect(lane(page)).toHaveAccessibleName('Chords in order: B, F#, E');
  await setUp.open(page);
  await expect(setUp.choice(page, 'Key it sounds in')).toHaveValue('0');
  await expect(setUp.choice(page, 'Capo')).toHaveCount(0);
  await setUp.close(page);

  await capo.press('Space');
  await expect(lane(page)).toHaveAccessibleName('Chords in order: G, D, C');
});

test('a song written without a capo can be played with one', async ({ page }) => {
  await open(page, 'morning-road', 'guitar');
  const capo = page.getByRole('switch', { name: 'With capo' });
  await expect(capo).not.toBeChecked();
  await capo.click();
  await setUp.open(page);
  await expect(setUp.choice(page, 'Capo')).toHaveValue('5');
  await expect(lane(page)).toHaveAttribute('aria-label', /^Chords in order: D, A, Bm7, G/);
});

test('a key with no pictures without a capo says so, and keeps the capo', async ({ page }) => {
  await open(page, 'yellow', 'guitar');
  await setUp.open(page);
  await setUp.choice(page, 'Key it sounds in').selectOption({ label: 'Bb major' });
  await expect(page.getByText(/This key needs a capo\. The app has no picture yet for/)).toBeVisible();
  const capo = page.getByRole('dialog').getByRole('switch', { name: 'With capo' });
  await expect(capo).toBeChecked();
  await expect(capo).toBeDisabled();
});

test('piano has no capo', async ({ page }) => {
  await open(page, 'yellow', 'piano');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Yellow');
  await expect(page.getByRole('switch')).toHaveCount(0);
});
