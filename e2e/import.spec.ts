import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { note, rest, score } from '../src/features/import/testScore.ts';
import { setUp } from './setUp.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

// Made up for these tests.
const sheet = `{title: The Test Song}
{artist: Nobody}
{key: G}
{sov}
[G]Testing a [Em7]line of [Cadd9]words, and a [D]very much longer line that cannot fit on a phone
{eov}
{soc}
[C]Round and [Bdim7]round
{eoc}`;
const tune = score([
  note('E5', 2) + note('E5', 2) + note('F5', 2) + note('G5', 2),
  note('G5', 3) + note('F5', 1) + rest(4),
]);

const add = async (page: Page, name: string, text: string | Buffer) => {
  await page.goto('/songs');
  await page.locator('input[type=file]').setInputFiles({ name, mimeType: '', buffer: Buffer.from(text) });
};
const useInstrument = (page: Page, instrument: string) =>
  page.addInitScript((value) => localStorage.setItem('learnmusic:preferences', JSON.stringify({ instrument: value })), instrument);
const lane = (page: Page) => page.locator('svg[aria-label^="Chords in order"]');
const heading = (page: Page) => page.getByRole('heading', { level: 1 });

test('a ChordPro file becomes a song that stays, and can be removed', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (request) => request.method() !== 'GET' && sent.push(request.url()));
  await add(page, 'test.cho', sheet);
  await expect(heading(page)).toHaveText('The Test Song');
  await expect(lane(page)).toHaveAccessibleName('Chords in order: G, Em7, Cadd9, D, C, Bdim7');
  await expect(page.getByText('very much longer')).toBeVisible();
  await expect(page.getByText(/Each chord gets one bar/)).toBeVisible();

  await page.reload();
  await expect(heading(page)).toHaveText('The Test Song');
  await page.getByRole('link', { name: 'Close and go to songs' }).click();
  await page.getByRole('link', { name: /The Test Song.*Nobody.*Chords/ }).click();

  await page.getByRole('button', { name: 'Remove this song' }).click();
  await expect(page.getByRole('button', { name: 'Keep it' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(heading(page)).toHaveText('The Test Song');
  await page.getByRole('button', { name: 'Remove this song' }).click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(heading(page)).toHaveText('Songs');
  await expect(page.getByRole('link', { name: /The Test Song/ })).toHaveCount(0);
  expect(sent).toEqual([]);
});

test('a chord with no picture says so, and the music goes on', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await add(page, 'test.cho', sheet);
  await page.getByRole('button', { name: 'Chorus' }).click();
  for (let i = 0; i < 18; i++) await page.getByRole('button', { name: 'Faster' }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByText('The app has no picture of Bdim7 yet. Its notes are B, D, F, Ab.')).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Pause' }).click();

  // Nothing breaks in another key, with a picking pattern, or without easier shapes.
  await setUp.open(page);
  const keys = setUp.choice(page, 'Key it sounds in');
  for (let i = 0; i < 12; i++) await keys.selectOption({ index: i });
  await expect(setUp.choice(page, 'Rhythm').getByRole('option', { name: /^Pick/ })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the words show the shapes that are being played', async ({ page }) => {
  await add(page, 'test.cho', '{key: G}\n{capo: 2}\n[G]one [D]two [C]three');
  const words = page.getByRole('region', { name: 'Words and chords' });
  await expect(words).toContainText(/G\s*one D\s*two C\s*three/);
  await page.getByRole('switch', { name: 'With capo' }).first().click();
  await expect(lane(page)).toHaveAccessibleName('Chords in order: A, E, D');
  await expect(words).toContainText(/A\s*one E\s*two D\s*three/);
});

test('a MusicXML file becomes a melody on both instruments', async ({ page }) => {
  await useInstrument(page, 'guitar');
  await add(page, 'tune.musicxml', tune);
  await expect(heading(page)).toHaveText('Test Tune');
  const written = page.getByRole('img', { name: 'Notes in order: E, E, F, G, G, F' });
  await expect(written).toHaveAttribute('aria-busy', 'false');
  await expect(page.getByText('On guitar, the notes are one octave lower')).toBeVisible();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('[data-note=E4][data-active]')).toBeVisible({ timeout: 15_000 });

  await useInstrument(page, 'piano');
  await page.reload();
  await expect(written).toHaveAttribute('aria-busy', 'false');
  await expect(page.locator('[data-note=G5]')).toBeVisible();
  await expect(page.getByText(/octave/)).toHaveCount(0);
});

test('a note held over a bar line is played from the lane', async ({ page }) => {
  await add(page, 'tune.xml', score([rest(6) + note('E4', 2), note('E4', 4).replace('</note>', '<tie type="stop"/></note>') + note('D4', 4)]));
  await expect(page.locator('svg[aria-label="Notes in order: E, D"]')).toBeVisible();
});

test('a file that cannot be opened says why, and adds nothing', async ({ page }) => {
  await add(page, 'notes.txt', 'Only words');
  await expect(page.getByRole('alert')).toContainText('found no chords');
  await add(page, 'song.mp3', Buffer.from([0x49, 0, 0, 3]));
  await expect(page.getByRole('alert')).toContainText('cannot read this kind of file');
  await page.goto('/my-songs/nothing');
  await expect(heading(page)).toHaveText(/not found|no page/i);
});

test('text in a file is only text', async ({ page }) => {
  await add(page, 'a.cho', '{title: <img src=x onerror=alert(1)>}\n[G]<b>bold</b><script>alert(1)</script>');
  await expect(heading(page)).toHaveText('<img src=x onerror=alert(1)>');
  await expect(page.getByRole('region', { name: 'Words and chords' })).toContainText('<b>bold</b>');
  await expect(page.locator('main img[src=x], main b, main script')).toHaveCount(0);
});

test('search finds the student’s own songs', async ({ page }) => {
  await add(page, 'test.cho', sheet);
  await page.getByRole('link', { name: 'Close and go to songs' }).click();
  await page.getByRole('button', { name: 'Search songs' }).click();
  await page.getByRole('searchbox', { name: 'Song or artist' }).fill('test song');
  await expect(page.getByRole('status')).toHaveText(/^1 song for/);
  await expect(page.getByRole('link', { name: /The Test Song/ })).toBeVisible();
});

test('the pages are easy to read and fit a narrow phone', async ({ page }) => {
  await add(page, 'test.cho', sheet);
  await expect(heading(page)).toHaveText('The Test Song');
  for (const path of [new URL(page.url()).pathname, '/songs']) {
    await page.goto(path);
    await expect(heading(page)).toBeVisible();
    await expect(page.getByText(/The Test Song/).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  }
  const controls = page.locator('.player-controls');
  await page.getByRole('link', { name: /The Test Song/ }).click();
  await expect(controls).toBeInViewport({ ratio: 1 });
});
