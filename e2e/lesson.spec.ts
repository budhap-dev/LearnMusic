import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { setUp } from './setUp.ts';
import { recordSounds } from './sounds.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

/** Presses Next until the lesson is finished. */
async function finishLesson(page: Page) {
  const finish = page.getByRole('button', { name: 'Finish' });
  while (!(await finish.isVisible())) {
    const before = await heading(page).textContent();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(heading(page)).not.toHaveText(before!);
  }
  await finish.click();
}

test('finish a lesson, reload, and progress is kept', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Start: Meet your guitar' }).click();
  await finishLesson(page);
  await expect(page.getByRole('button', { name: 'Meet your guitar done' })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Stage 1 of 5. One of seven done.');
  await expect(page.getByRole('link', { name: 'Carry on: Hold it comfortably' })).toBeFocused();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Meet your guitar done' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Carry on: Hold it comfortably' })).toBeVisible();
});

test('a lesson works by keyboard, and focus follows each step', async ({ page }) => {
  await page.goto('/learn/guitar-1-01');
  const first = await heading(page).textContent();
  await page.getByRole('button', { name: 'Next' }).focus();
  await page.keyboard.press('Enter');
  await expect(heading(page)).not.toHaveText(first!);
  await expect(heading(page)).toBeFocused();
});

test('the phase buttons show where the student is, and lead to any step', async ({ page }) => {
  await page.goto('/learn/guitar-1-06');
  const steps = page.getByRole('navigation', { name: 'Steps of this lesson' }).getByRole('button');
  const current = page.locator('nav [aria-current=step]');
  await expect(steps).toHaveText(['See', 'Slowly', 'See', /^Slowly, 2 steps/, 'In time']);
  await expect(current).toHaveText('See');
  await page.getByRole('button', { name: 'Next: try it slowly' }).click();
  await expect(current).toHaveText('Slowly');

  await steps.nth(3).click();
  await expect(heading(page)).toBeFocused();
  await expect(current).toHaveText(/^Slowly, step 1 of 2/);
  await expect(page.getByRole('button', { name: 'Next: another slow try' })).toBeVisible();

  // Every button is large enough to touch, and nothing is cut off.
  for (const step of await steps.all()) {
    const box = (await step.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(await step.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
  }
  await steps.nth(0).click();
  await expect(heading(page)).toHaveText('E, F and G');
});

test('dragging across the strings plays each one, and a muted string stays silent', async ({ page }) => {
  await recordSounds(page);
  await page.goto('/learn/guitar-2-03');
  const neck = page.getByRole('img', { name: /^C major/ });
  const box = (await neck.boundingBox())!;
  // The strings cross the screen on a computer, and run down it on a phone.
  const sideways = box.width > 640;
  const at = (part: number) =>
    sideways
      ? { x: box.x + box.width * 0.7, y: box.y + box.height * (1 - part) }
      : { x: box.x + box.width * part, y: box.y + box.height * 0.7 };
  const sounds = () => page.evaluate(() => window.started.length);

  // String 6 is crossed out.
  await page.mouse.move(at(0.08).x, at(0.08).y);
  await page.mouse.down();
  expect(await sounds()).toBe(0);
  await page.mouse.move(at(0.99).x, at(0.99).y, { steps: 12 });
  await page.mouse.up();
  expect(await sounds()).toBe(5);
  await expect(neck.locator('[data-lit]')).toHaveCount(5);

  // Moving without pressing plays nothing. One touch plays one string.
  await page.mouse.move(at(0.5).x, at(0.5).y, { steps: 4 });
  expect(await sounds()).toBe(5);
  await page.mouse.click(at(0.58).x, at(0.58).y);
  expect(await sounds()).toBe(6);

  // The button does the same for people who do not use a pointer.
  await page.getByRole('button', { name: 'Hear it', exact: true }).focus();
  await page.keyboard.press('Enter');
  expect(await sounds()).toBe(11);
});

test('a finger plays across the strings, and scrolls the page along them', async ({ page, context, hasTouch }) => {
  test.skip(!hasTouch, 'Needs a touch screen.');
  await recordSounds(page);
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/learn/guitar-1-04'); // E minor, where every string sounds.
  const box = (await page.getByRole('img', { name: /^E minor/ }).boundingBox())!;
  const touch = await context.newCDPSession(page);
  /** Real touches, because a browser may take a drag for scrolling. Mouse events never do that. */
  const drag = async (from: { x: number; y: number }, to: { x: number; y: number }) => {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
    for (let i = 1; i <= 12; i++) {
      const at = { x: from.x + ((to.x - from.x) * i) / 12, y: from.y + ((to.y - from.y) * i) / 12 };
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at] });
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const scrolled = () => page.evaluate(() => window.scrollY);

  await drag({ x: box.x + 10, y: box.y + 120 }, { x: box.x + box.width - 8, y: box.y + 120 });
  await expect.poll(() => page.evaluate(() => window.started.length)).toBe(6);
  expect(await scrolled()).toBe(0);

  await drag({ x: box.x + 150, y: box.y + 160 }, { x: box.x + 150, y: box.y + 20 });
  await expect.poll(scrolled).toBeGreaterThan(50);
});

for (const guitarHand of ['right', 'left']) {
  test(`the names of the parts fit in the picture, ${guitarHand}-handed`, async ({ page }) => {
    await page.addInitScript(
      (hand) => localStorage.setItem('learnmusic:preferences', JSON.stringify({ guitarHand: hand })),
      guitarHand,
    );
    await page.goto('/learn/guitar-1-03');
    const label = await page.getByText('Head and tuning pegs').boundingBox();
    const picture = await page.getByRole('img', { name: /head and tuning pegs/ }).boundingBox();
    expect(label!.x).toBeGreaterThan(picture!.x);
    expect(label!.x + label!.width).toBeLessThan(picture!.x + picture!.width);
  });
}

test('a stage check needs every box ticked', async ({ page }) => {
  await page.goto('/learn/guitar-1-check');
  const ready = page.getByRole('button', { name: 'I am ready' });
  await expect(ready).toBeDisabled();
  for (const box of await page.getByRole('checkbox').all()) await box.check();
  await ready.click();
  await expect(page).toHaveURL(/\/$/); // The lessons are not done, so the student is still in stage 1.
  await expect(page.getByRole('button', { name: 'Ready to move on? done' })).toBeVisible();
});

test('a check of a later stage goes back to that stage', async ({ page }) => {
  await page.goto('/learn/guitar-5-check');
  await expect(page.getByRole('button', { name: 'I am ready' })).toBeDisabled();
  for (const box of await page.getByRole('checkbox').all()) await box.check();
  await page.getByRole('button', { name: 'I am ready' }).click();
  // Only the check is done, so the rest of stage 5 is still there to play.
  await expect(heading(page)).toHaveText('Confident player');
  await expect(page.getByRole('button', { name: 'Ready to move on? done' })).toBeVisible();
});

test('a picking pattern shows which string each finger plucks, and follows the chord', async ({ page }) => {
  await page.goto('/songs/quiet-river');
  await setUp.open(page);
  await setUp.choice(page, 'Rhythm').selectOption({ label: 'Pick one string a beat' });
  await setUp.close(page);
  const pattern = page.getByRole('img', { name: /^Picking pattern/ });
  await expect(pattern).toHaveAccessibleName(
    'Picking pattern: 1 thumb on string 5, 2 index on string 3, 3 middle on string 2, 4 ring on string 1',
  );
  await page.getByRole('button', { name: 'Outro' }).click();
  await expect(pattern).toHaveAccessibleName(/1 thumb on string 4/);
});

test('quiet bars tell the student to keep playing', async ({ page }) => {
  await page.goto('/learn/guitar-5-04');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByText('Quiet bar: keep playing!')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Play with the sound')).toBeVisible({ timeout: 15_000 });
});

test('progress can be saved to a file and opened on another device', async ({ page, browser }) => {
  await page.goto('/learn/guitar-1-01');
  await finishLesson(page);
  await expect(page.getByRole('button', { name: 'Meet your guitar done' })).toBeVisible();
  await page.goto('/settings');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save to a file' }).click();
  const file = await (await download).path();
  expect(readFileSync(file, 'utf8')).toContain('guitar-1-01');

  const other = await (await browser.newContext()).newPage();
  await other.goto('/settings');
  await other.locator('input[type=file]').setInputFiles({
    name: 'progress.json',
    mimeType: 'application/json',
    buffer: readFileSync(file),
  });
  await expect(other.getByRole('status')).toHaveText('Added 1 finished lesson.');
  await other.goto('/');
  await expect(other.getByRole('button', { name: 'Meet your guitar done' })).toBeVisible();
});

test('progress can be reset, after a question, and brought back from a file', async ({ page }) => {
  const progress = ['guitar-1-01', 'guitar-1-02', 'guitar-1-check', 'piano-1-01'].map((lessonId) => ({
    lessonId,
    completedAt: '2026-01-02T03:04:05.000Z',
  }));
  const open = () =>
    page.locator('input[type=file]').setInputFiles({
      name: 'progress.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ app: 'LearnMusic', version: 1, progress })),
    });
  const reset = page.getByRole('button', { name: 'Reset progress' });
  const question = page.getByRole('dialog', { name: 'Reset your progress?' });

  await page.goto('/settings');
  await expect(reset).toBeDisabled();
  await page.getByRole('radio', { name: 'Campfire' }).check();
  await open();
  await expect(reset).toBeEnabled();

  // By keyboard. Enter on the safe choice keeps everything, and so does Escape.
  for (const key of ['Enter', 'Escape']) {
    await reset.focus();
    await page.keyboard.press('Enter');
    await expect(question).toContainText('2 guitar lessons, 1 piano lesson and 1 stage check');
    await expect(page.getByRole('button', { name: 'Keep my progress' })).toBeFocused();
    await page.keyboard.press(key);
    await expect(question).toBeHidden();
    await expect(reset).toBeFocused();
  }

  await reset.click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await question.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByRole('status')).toContainText('Your progress is reset.');
  await expect(page.getByRole('heading', { name: 'Your progress' })).toBeFocused();
  await expect(reset).toBeDisabled();

  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Start: Meet your guitar' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'folk');

  await page.goto('/settings');
  await expect(reset).toBeDisabled();
  await open();
  await expect(page.getByRole('status')).toHaveText('Added 4 finished lessons.');
  await expect(reset).toBeEnabled();
});

test('an unknown lesson says so', async ({ page }) => {
  await page.goto('/learn/guitar-9-99');
  await expect(heading(page)).toHaveText('Page not found');
});

// Every lesson in the path, so a new one is checked without changing this file.
const paths = ['guitar', 'piano'].map(
  (name) =>
    JSON.parse(readFileSync(`content/paths/${name}.json`, 'utf8')) as {
      stages: { lessons: string[] }[];
    },
);

for (const id of paths.flatMap((path) => path.stages.flatMap((stage) => stage.lessons))) {
  test(`${id} is accessible and fits the screen at every step`, async ({ page }, info) => {
    test.slow();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    // Light on the phone and dark on the desktop covers both without doubling the time.
    await page.emulateMedia({ colorScheme: info.project.name === 'phone' ? 'light' : 'dark' });
    await page.goto(`/learn/${id}`);

    const { steps } = JSON.parse(readFileSync(`content/lessons/${id}.json`, 'utf8')) as {
      steps: { title: string; phase: 'see' | 'hear' | 'slow' | 'in-time' }[];
    };
    const names = { see: 'See', hear: 'Hear', slow: 'Slowly', 'in-time': 'In time' };
    const finish = page.getByRole('button', { name: 'Finish' });
    for (const { title, phase } of steps) {
      await expect(heading(page)).toHaveText(title);
      await expect(page.locator('nav [aria-current=step]')).toHaveText(new RegExp(`^${names[phase]}`));
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations, await heading(page).innerText()).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(0);
      if (title !== steps.at(-1)!.title) await page.getByRole('button', { name: 'Next' }).click();
    }
    await finish.click();
    // Back on the neck, with its note in place.
    await expect(page.locator('main ol').last().locator(`[data-finished="${id}"]`)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('playing along: controls stay on screen and the right place lights up', async ({ page }) => {
  await page.goto('/learn/guitar-1-07');
  const play = page.getByRole('button', { name: 'Play' });
  await expect(play).toBeInViewport({ ratio: 1 });

  // Space plays, as long as no button has focus.
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Pause' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('img', { name: /Notes in order/ })).toBeInViewport({ ratio: 1 });

  // The tune starts E E F G, so the lights must follow that order.
  const lit = page.locator('svg [data-note][data-active]');
  for (const note of ['E4', 'F4', 'G4', 'F4']) {
    await expect(lit).toHaveAttribute('data-note', note, { timeout: 10_000 });
  }

  // Leaving the step stops the music.
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
});
