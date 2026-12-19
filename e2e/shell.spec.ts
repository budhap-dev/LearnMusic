import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const paths = [
  '/',
  '/path',
  '/songs',
  '/tools',
  '/settings',
  '/lab',
  '/no-such-page',
];
const LIGHT_PAGE = 'rgb(255, 245, 238)';
const DARK_PAGE = 'rgb(29, 16, 36)';

const palettes = {
  'Sunset stage': 'sunset',
  'Neon synth': 'neon',
  'Vinyl lounge': 'lounge',
  Campfire: 'campfire',
  Blossom: 'blossom',
};

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

const pageAnimation = (page: Page) =>
  page.locator('main > div').evaluate((element) => {
    const { animationDuration } = getComputedStyle(element);
    return { animationDuration, running: element.getAnimations().length };
  });

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme, contextOptions: { reducedMotion: 'reduce' } });

    for (const path of paths) {
      test(`${path} is accessible and fits the screen`, async ({ page }) => {
        await page.goto(path);
        await expect(heading(page)).toBeVisible();
        await expect(page.locator('body')).toHaveCSS(
          'background-color',
          colorScheme === 'light' ? LIGHT_PAGE : DARK_PAGE,
        );

        for (const instrument of ['Guitar', 'Piano']) {
          await page.getByRole('radio', { name: instrument }).check();
          expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        }

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }
  });
}

for (const [name, id] of Object.entries(palettes)) {
  test(`the ${name} theme is accessible and fits the screen`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/settings');
    await page.getByRole('radio', { name }).check();
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      for (const path of ['/settings', '/', '/path', '/songs', '/tools', '/songs/yellow', '/learn/guitar-1-check']) {
        await page.goto(path);
        await expect(heading(page)).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-palette', id);
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow).toBeLessThanOrEqual(0);
      }
    }
  });

  test(`the ${name} pictures move once, for five seconds at most, or not at all`, async ({ page }) => {
    const movement = () =>
      page.evaluate(() =>
        document
          .getAnimations()
          .filter(({ effect }) => (effect as KeyframeEffect).target?.closest('.scene'))
          .map(({ effect }) => Number(effect!.getComputedTiming().endTime)),
      );
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/settings');
    await page.getByRole('radio', { name }).check();
    for (const path of ['/settings', '/']) {
      await page.goto(path);
      await expect(heading(page)).toBeVisible();
      const ends = await movement();
      expect(ends.length).toBeGreaterThan(0);
      expect(Math.max(...ends)).toBeLessThanOrEqual(5000);
    }
    // Nothing but the music moves on a song screen.
    await page.goto('/songs/yellow');
    await expect(heading(page)).toBeVisible();
    await expect(page.locator('.scene')).toHaveCount(0);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(heading(page)).toBeVisible();
    expect(await movement()).toEqual([]);
  });
}

test('a theme applies before the app loads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Blossom' }).check();
  // Without the app's own code, only the script in index.html can set the colours.
  await page.route('**/assets/*.js', (route) => route.abort());
  await page.reload();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(30, 19, 31)');
});

test('touch targets are at least 44 px', async ({ page }) => {
  const smallest = 44 - 0.01; // Browsers report sizes with tiny rounding errors.
  await page.goto('/settings');
  const targets = await page.locator('nav a, label').all();
  expect(targets).toHaveLength(19);
  for (const target of targets) {
    const box = await target.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(smallest);
    expect(box?.height).toBeGreaterThanOrEqual(smallest);
  }
});

test('the header stays on one line', async ({ page }) => {
  await page.goto('/');
  await expect(heading(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const header = await page.getByRole('banner').boundingBox();
  expect(header?.height).toBeLessThan(80);
});

test('settings survive a reload and apply before the app loads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Dark' }).check();
  await page.getByRole('radio', { name: 'Reduced' }).check();
  await page.getByRole('radio', { name: 'Piano' }).check();

  await page.reload();
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Reduced' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Piano' })).toBeChecked();

  // Without the app's own code, only the script in index.html can set the theme.
  await page.route('**/assets/*.js', (route) => route.abort());
  await page.reload();
  await expect(page.locator('#root')).toBeEmpty();
  await expect(page.locator('body')).toHaveCSS('background-color', DARK_PAGE);
});

test('a light theme can be chosen on a dark device', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/settings');
  await expect(page.locator('body')).toHaveCSS('background-color', DARK_PAGE);
  await page.getByRole('radio', { name: 'Light' }).check();
  await expect(page.locator('body')).toHaveCSS('background-color', LIGHT_PAGE);
});

test('works by keyboard alone', async ({ page }) => {
  await page.goto('/');
  await expect(heading(page)).toHaveText('Learn guitar');

  await page.keyboard.press('Tab');
  const skipLink = page.getByRole('link', { name: 'Skip to content' });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: 'Guitar' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(heading(page)).toHaveText('Learn piano');

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Home' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(heading(page)).toHaveText('Your piano path');
  await expect(page.getByRole('main')).toBeFocused();
});

test('the skip link moves focus past the navigation', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(heading(page)).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Go to the home page' })).toBeFocused();
});

test.describe('movement', () => {
  test('pages slide in by default', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    expect((await pageAnimation(page)).animationDuration).toBe('0.2s');
  });

  test('nothing moves when the device asks for less', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    expect(await pageAnimation(page)).toEqual({ animationDuration: '0s', running: 0 });
  });

  test('nothing moves when Settings asks for less', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/settings');
    await page.getByRole('radio', { name: 'Reduced' }).check();
    await page.getByRole('link', { name: 'Songs' }).click();
    await expect(heading(page)).toHaveText('Songs');
    expect(await pageAnimation(page)).toEqual({ animationDuration: '0s', running: 0 });
  });
});
