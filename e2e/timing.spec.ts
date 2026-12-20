import { expect, test, type Page } from '@playwright/test';

const beat = async (page: Page) => Number(await page.getByTestId('beat').textContent());
const gap = async (page: Page) => parseInt((await page.getByTestId('gap').textContent()) ?? '', 10);

test('diagrams stay on the beat through a speed change, a pause and a stalled screen', async ({
  page,
}) => {
  await page.goto('/lab');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(() => beat(page)).toBeLessThan(0); // Count-in.
  await expect.poll(() => beat(page), { timeout: 10_000 }).toBeGreaterThanOrEqual(1);

  for (let i = 0; i < 8; i++) await page.getByRole('button', { name: 'Faster' }).click();
  await expect(page.getByLabel('Speed')).toContainText('120');
  const before = await beat(page);
  await expect.poll(() => beat(page)).toBeGreaterThanOrEqual(before + 3);

  // A background tab gets no animation frames, while the sound carries on.
  await page.evaluate(() => {
    const real = window.requestAnimationFrame.bind(window);
    const waiting: FrameRequestCallback[] = [];
    window.requestAnimationFrame = (callback) => waiting.push(callback);
    setTimeout(() => {
      window.requestAnimationFrame = real;
      waiting.forEach((callback) => real(callback));
    }, 1600);
  });
  const stalled = await beat(page);
  await expect.poll(() => beat(page)).toBeGreaterThanOrEqual(stalled + 3);

  await page.getByRole('button', { name: 'Pause' }).click();
  await page.waitForTimeout(100);
  const paused = await beat(page);
  await page.waitForTimeout(400);
  expect(await beat(page)).toBe(paused);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(() => beat(page)).not.toBe(paused);

  expect(await gap(page)).toBeLessThan(25);
});

test('the music loops back to the start without a second count-in', async ({ page }) => {
  await page.goto('/lab');
  for (let i = 0; i < 16; i++) await page.getByRole('button', { name: 'Faster' }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(() => beat(page), { timeout: 15_000, intervals: [40] }).toBe(15);
  await expect.poll(() => beat(page), { intervals: [40] }).toBeLessThan(5);
  expect(await beat(page)).toBeGreaterThanOrEqual(0);
  expect(await gap(page)).toBeLessThan(25);
});
