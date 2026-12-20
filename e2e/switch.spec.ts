import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { recordSounds } from './sounds.ts';

test('choosing an instrument plays one very short note, and opening the app plays none', async ({ page }) => {
  await recordSounds(page);
  const sounds = () => page.evaluate(() => window.started.map(({ length }) => length));
  await page.goto('/');
  const piano = page.getByRole('radio', { name: 'Piano' });
  await expect(piano).toBeVisible();
  expect(await sounds()).toEqual([]);

  await piano.check();
  expect(await sounds()).toHaveLength(1);
  // The arrow keys change it too.
  await piano.press('ArrowLeft');
  await expect(page.getByRole('radio', { name: 'Guitar' })).toBeChecked();
  expect(await sounds()).toHaveLength(2);
  expect(Math.max(...(await sounds()))).toBeLessThanOrEqual(0.5);

  // Moving to another page is not a choice.
  await page.getByRole('link', { name: 'Songs', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Songs');
  expect(await sounds()).toHaveLength(2);
});

test('the instrument still changes when there can be no sound', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.AudioContext = class {
      constructor() {
        throw new Error('No sound here');
      }
    } as unknown as typeof AudioContext;
  });
  await page.goto('/');
  await page.getByRole('radio', { name: 'Piano' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'hall');
  expect(errors).toEqual([]);
});

test('the first page does not load the music engine for one note', async ({ page }) => {
  // The name of the file can change with each build, so look for the engine's own words inside.
  const loaded: string[] = [];
  page.on('request', (request) => loaded.push(new URL(request.url()).pathname));
  const engine = () =>
    loaded.filter((path) => path.endsWith('.js') && readFileSync(`dist${path}`, 'utf8').includes('lookAhead'));
  await page.goto('/');
  await page.getByRole('radio', { name: 'Piano' }).check();
  await page.waitForLoadState('networkidle');
  expect(engine()).toEqual([]);

  await page.goto('/songs/morning-road');
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  expect(engine()).toHaveLength(1);
});
