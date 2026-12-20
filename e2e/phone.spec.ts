import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const insideScreen = async (page: Page, name: string, element: ReturnType<Page['locator']>) => {
  const box = (await element.boundingBox())!;
  const { width, height } = page.viewportSize()!;
  expect(box.x, `${name}: left`).toBeGreaterThanOrEqual(0);
  expect(box.y, `${name}: top`).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, `${name}: right`).toBeLessThanOrEqual(width);
  expect(box.y + box.height, `${name}: bottom`).toBeLessThanOrEqual(height);
  return box;
};

const cases = [
  { name: 'guitar chords', path: '/songs/photograph', instrument: 'guitar', diagram: /^D major/ },
  { name: 'piano chords', path: '/songs/photograph', instrument: 'piano', diagram: /^Right hand/ },
  { name: 'a piano song with parts, its chords', path: '/songs/morning-road', instrument: 'piano', diagram: /^Right hand/ },
  { name: 'a guitar melody', path: '/songs/ode-to-joy', instrument: 'guitar', diagram: /^Notes in order/ },
  { name: 'a piano melody', path: '/songs/ode-to-joy', instrument: 'piano', diagram: /^Notes in order/ },
];

// The smallest iPhone and a common large one, without the browser's own bars.
for (const viewport of [
  { width: 568, height: 320 },
  { width: 734, height: 343 },
]) {
  test.describe(`held sideways, ${viewport.width} px wide`, () => {
    test.use({ viewport });

    for (const { name, path, instrument, diagram } of cases) {
      test(`the controls never cover ${name}`, async ({ page }) => {
        await page.addInitScript(
          (value) => localStorage.setItem('learnmusic:preferences', JSON.stringify({ instrument: value })),
          instrument,
        );
        await page.goto(path);
        await page.getByRole('button', { name: 'Play', exact: true }).click();
        await expect(page.getByRole('button', { name: 'Pause' })).toBeInViewport({ ratio: 1 });

        const picture = page.getByRole('img', { name: diagram });
        await expect(picture).toBeInViewport({ ratio: 0.99 });
        await insideScreen(page, 'lane or score', page.getByRole('img', { name: /in order/ }));
        const shown = await insideScreen(page, 'diagram', picture);
        const controls = await insideScreen(page, 'controls', page.getByRole('group', { name: 'Player' }));
        if (name.endsWith('chords')) {
          const title = (await page.locator('h1 + p').boundingBox())!;
          const chord = (await page.locator('.player-now > *').boundingBox())!;
          expect(chord.y, 'the chord is below the title').toBeGreaterThanOrEqual(title.y + title.height - 1);
          expect(chord.y + chord.height, 'and above the controls').toBeLessThanOrEqual(controls.y + 1);
        }
        expect(controls.x + controls.width).toBeLessThanOrEqual(shown.x);
      });
    }
  });
}

test('the app has an icon and can be added to a home screen', async ({ page, request }) => {
  await page.goto('/');
  const href = (rel: string) => page.locator(`link[rel="${rel}"]`).getAttribute('href');
  const manifest = (await (await request.get((await href('manifest'))!)).json()) as {
    display: string;
    icons: { src: string }[];
  };
  expect(manifest.display).toBe('standalone');
  for (const src of [await href('icon'), await href('apple-touch-icon'), ...manifest.icons.map((icon) => icon.src)]) {
    const response = await request.get(src!);
    expect(response.headers()['content-type'], src!).toMatch(/^image\//);
  }
});
