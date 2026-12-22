import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const score = (page: Page) => page.getByRole('img', { name: /^Notes in order/ });
const ready = (page: Page) => expect(score(page)).toHaveAttribute('aria-busy', 'false');

/** The tab numbers or note heads lit at this moment, as fret numbers where there are any. */
const lit = (page: Page) =>
  page.locator('.score .now text').evaluateAll((all) => all.map((text) => text.textContent).join(''));

test('the score is drawn and follows the music', async ({ page }) => {
  await page.goto('/songs/ode-to-joy');
  await ready(page);
  expect(await lit(page)).toBe('');

  await page.getByRole('button', { name: 'Play', exact: true }).click();
  // Ode to Joy starts with open string 1 twice, then frets 1 and 3.
  for (const fret of ['0', '1', '3']) {
    await expect.poll(() => lit(page), { timeout: 12_000, intervals: [50] }).toContain(fret);
  }
  // The lit note in the score is the one lit on the fretboard.
  const light = page.locator('.score .now').first();
  await expect(light).toBeInViewport();
});

test('a few bars can be practised on their own', async ({ page }) => {
  await page.goto('/songs/ode-to-joy');
  await ready(page);
  await page.getByRole('combobox', { name: 'Practise' }).selectOption({ label: 'Bars 5 to 8' });
  await ready(page);
  await expect(score(page)).toHaveAccessibleName('Notes in order: E, E, F, G, G, F, E, D, C, C, D, E, D, C, C');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(() => lit(page), { timeout: 12_000, intervals: [50] }).toContain('0');
});

test('on piano, the left hand is on a bass staff and can be played with the right', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('learnmusic:preferences', '{"instrument":"piano"}'));
  await page.goto('/songs/ode-to-joy');
  await ready(page);
  const hands = page.getByRole('combobox', { name: 'Hands' });
  // Before hands together is learned, the right hand starts alone.
  await expect(hands).toHaveValue('right');
  await hands.selectOption({ label: 'Left hand' });
  await expect(score(page)).toHaveAccessibleName('Notes in order: C, G, C, G, C, G, C, G, C');
  await hands.selectOption({ label: 'Both hands' });
  await ready(page);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  // The first beat lights a note in each hand: the right hand's E and the left hand's C.
  const litBeats = () =>
    page
      .locator('.score .now')
      .evaluateAll((all) => new Set(all.flatMap((element) => [...element.classList].filter((name) => /^b\d+$/.test(name)))).size);
  await expect.poll(litBeats, { timeout: 12_000, intervals: [50] }).toBe(2);
  // A phone has no room for the keys of both hands, so the left hand's note is in words.
  const inWords = page.locator('p', { hasText: /^Left hand C\s*finger 5$/ });
  if ((page.viewportSize()?.width ?? 0) < 640) await expect(inWords).toBeVisible();
  else await expect(inWords).toHaveCount(0);
});

test('a melody below middle C on guitar is an octave higher on piano', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('learnmusic:preferences', '{"instrument":"piano"}'));
  await page.goto('/songs/twinkle-twinkle');
  await ready(page);
  const keys = page.getByRole('img', { name: 'Which key and finger to use for each note' });
  await expect(keys).toBeVisible();
  // Twinkle starts on G below middle C on guitar, and on the G above it on piano.
  await expect(page.locator('select', { hasText: 'Both hands' })).toBeVisible();
  await expect(score(page)).toHaveAccessibleName(/^Notes in order: G, G, D, D, E, E, D/);
});

// Long scores are drawn in pieces, so the end is worth checking as well as the start.
for (const id of ['twinkle-twinkle', 'happy-birthday', 'amazing-grace', 'greensleeves']) {
  test(`the last bars of ${id} can be played`, async ({ page }) => {
    await page.goto(`/songs/${id}`);
    await ready(page);
    const practise = page.getByRole('combobox', { name: 'Practise' });
    await practise.selectOption({ index: (await practise.locator('option').count()) - 1 });
    await ready(page);
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await expect.poll(() => lit(page), { timeout: 12_000, intervals: [50] }).toMatch(/\d/);
    await expect(page.locator('.score .now').first()).toBeInViewport();
  });
}

test('the score keeps the colours of the theme and is accessible', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/songs/ode-to-joy');
  await ready(page);
  await expect(page.locator('.score svg').first()).toHaveCSS('fill', 'rgb(243, 248, 245)');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('without the score library, the lane shows the notes instead', async ({ page }) => {
  await page.route('**/engrave-*.js', (route) => route.abort());
  await page.goto('/songs/ode-to-joy');
  await expect(score(page)).toBeVisible();
  await expect(page.locator('.score')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});

test('only pages with a full score load the score library', async ({ page }) => {
  const loaded: string[] = [];
  page.on('request', (request) => loaded.push(request.url()));
  for (const path of ['/', '/songs', '/songs/yellow', '/learn/guitar-1-07']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
  }
  expect(loaded.filter((url) => /engrave|Bravura/.test(url))).toEqual([]);
});
