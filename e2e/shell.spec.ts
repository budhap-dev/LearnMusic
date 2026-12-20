import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const paths = [
  '/',
  '/stages',
  '/stages/4',
  '/songs',
  '/tools',
  '/settings',
  '/lab',
  '/lab/listening',
  '/no-such-page',
];
const LIGHT_PAGE = 'rgb(185, 218, 205)';
const DARK_PAGE = 'rgb(15, 56, 51)';

const palettes = {
  Surf: 'surf',
  'Jazz club': 'jazz',
  'Concert hall': 'hall',
  Synthwave: 'synth',
  Campfire: 'folk',
  'Record shop': 'vinyl',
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
        await expect(page.locator('.backdrop svg')).toHaveCount(4);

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
      for (const path of ['/settings', '/', '/stages', '/songs', '/tools', '/songs/yellow', '/learn/guitar-1-check']) {
        await page.goto(path);
        await expect(heading(page)).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-palette', id);
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow).toBeLessThanOrEqual(0);
      }
    }
  });
}

test('each instrument keeps its own theme', async ({ page }) => {
  const html = page.locator('html');
  await page.goto('/settings');
  await expect(html).toHaveAttribute('data-palette', 'surf');
  await page.getByRole('radio', { name: 'Jazz club' }).check();
  await page.getByRole('radio', { name: 'Piano' }).check();
  await expect(html).toHaveAttribute('data-palette', 'hall');
  await page.getByRole('radio', { name: 'Record shop' }).check();
  await page.reload();
  await expect(html).toHaveAttribute('data-palette', 'vinyl');
  await page.getByRole('radio', { name: 'Guitar' }).check();
  await expect(html).toHaveAttribute('data-palette', 'jazz');
  await expect(page.getByRole('radio', { name: 'Jazz club' })).toBeChecked();
});

test('settings saved before the redesign carry over', async ({ page }) => {
  await page.goto('/no-such-page');
  await page.evaluate(() =>
    localStorage.setItem(
      'learnmusic:preferences',
      JSON.stringify({ theme: 'dark', palette: 'neon', motion: 'reduced', instrument: 'piano', guitarHand: 'left' }),
    ),
  );
  await page.goto('/settings');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'synth');
  for (const name of ['Synthwave', 'Down', 'Reduced', 'Piano', 'Left-handed']) {
    await expect(page.getByRole('radio', { name })).toBeChecked();
  }
  await page.getByRole('radio', { name: 'Guitar' }).check();
  await expect(page.getByRole('radio', { name: 'Synthwave' })).toBeChecked();
});

test('the drawings never appear in a lesson or a song', async ({ page }) => {
  for (const path of ['/songs/yellow', '/learn/guitar-1-01']) {
    await page.goto(path);
    await expect(heading(page)).toBeVisible();
    await expect(page.locator('.backdrop')).toHaveCount(0);
  }
  await page.goto('/learn/guitar-1-check');
  await expect(page.locator('.backdrop')).toHaveCount(1);
});

test('the toolbar of the browser takes the colour of the page', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/settings');
  const toolbar = page.locator('meta[name="theme-color"]');
  await expect(toolbar).toHaveAttribute('content', LIGHT_PAGE);
  await page.getByRole('radio', { name: 'Down' }).check();
  await expect(toolbar).toHaveAttribute('content', DARK_PAGE);
});

test('a theme applies before the app loads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Synthwave' }).check();
  // Without the app's own code, only the script in index.html can set the colours.
  await page.route('**/assets/*.js', (route) => route.abort());
  await page.reload();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(42, 29, 94)');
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
  // 768 px is where the links move into the header.
  for (const width of [page.viewportSize()!.width, 768]) {
    await page.setViewportSize({ width, height: 800 });
    const header = await page.getByRole('banner').boundingBox();
    expect(header?.height, `${width} px wide`).toBeLessThan(80);
  }
});

test('settings survive a reload and apply before the app loads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Down' }).check();
  await page.getByRole('radio', { name: 'Reduced' }).check();
  await page.getByRole('radio', { name: 'Piano' }).check();

  await page.reload();
  await expect(page.getByRole('radio', { name: 'Down' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Reduced' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Piano' })).toBeChecked();

  // Without the app's own code, only the script in index.html can set the theme.
  await page.route('**/assets/*.js', (route) => route.abort());
  await page.reload();
  await expect(page.locator('#root')).toBeEmpty();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(74, 23, 51)');
});

test('a light theme can be chosen on a dark device', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/settings');
  await expect(page.locator('body')).toHaveCSS('background-color', DARK_PAGE);
  await page.getByRole('radio', { name: 'Up' }).check();
  await expect(page.locator('body')).toHaveCSS('background-color', LIGHT_PAGE);
});

test('works by keyboard alone', async ({ page }) => {
  const inHeader = page.viewportSize()!.width >= 768;
  await page.goto('/');
  await expect(heading(page)).toHaveText('First sounds');

  await page.keyboard.press('Tab');
  const skipLink = page.getByRole('link', { name: 'Skip to content' });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Learn', exact: true })).toBeFocused();
  for (const name of ['Songs', 'Tools', 'Settings']) {
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name, exact: true })).toBeFocused();
  }
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: 'Guitar' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', { name: 'Find C' })).toBeVisible();

  // On a phone the next stop is All stages. On the desktop it is the open lesson.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: inHeader ? /^Start/ : 'All stages' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('link', { name: 'Settings' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(heading(page)).toHaveText('Settings');
  await expect(page.getByRole('main')).toBeFocused();
});

test('the skip link moves focus past the navigation', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(heading(page)).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Go to Learn' })).toBeFocused();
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
