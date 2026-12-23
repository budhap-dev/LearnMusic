import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

async function open(page: Page, path: string, { done = [], ...preferences }: { done?: string[]; instrument?: string; guitarHand?: string } = {}) {
  await page.goto('/settings');
  await page.evaluate((value) => localStorage.setItem('learnmusic:preferences', JSON.stringify(value)), preferences);
  if (done.length > 0) {
    const progress = done.map((lessonId) => ({ lessonId, completedAt: '2026-12-01T10:00:00.000Z' }));
    await page.locator('input[type=file]').setInputFiles({
      name: 'progress.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ app: 'LearnMusic', version: 1, progress })),
    });
    await expect(page.getByRole('status')).toContainText('Added');
  }
  await page.goto(path);
  await expect(heading(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** The lessons of the stage, in order. Each is the size of its fret or key. */
const steps = (page: Page) => page.locator('main ol').last().locator('> li');

const courses = [
  { instrument: 'guitar', stages: 5, first: 'Meet your guitar', second: 'Hold it comfortably', later: 'Tune up' },
  { instrument: 'piano', stages: 2, first: 'Sit and shape your hands', second: 'Find C', later: 'Number your fingers' },
];

for (const { instrument, stages, first, second, later } of courses) {
  test(`${instrument}: start, carry on, repeat and look ahead`, async ({ page }) => {
    await open(page, '/', { instrument });
    await expect(page.getByRole('status')).toHaveText('Stage 1 of 5. None of seven done.');
    await expect(page.getByRole('link', { name: `Start: ${first}` })).toBeVisible();

    await open(page, '/', { instrument, done: [`${instrument}-1-01`] });
    await expect(page.getByRole('status')).toHaveText('Stage 1 of 5. One of seven done.');
    await expect(page.getByRole('link', { name: `Carry on: ${second}` })).toBeVisible();

    await page.getByRole('button', { name: `${first} done` }).click();
    await expect(page.getByRole('link', { name: `Play it again: ${first}` })).toBeVisible();
    // With another lesson open, the next one says so in words.
    await expect(page.getByRole('button', { name: `${second} Next` })).toBeVisible();

    await page.getByRole('button', { name: later }).click();
    await page.getByRole('link', { name: `Look ahead: ${later}` }).click();
    await expect(page).toHaveURL(new RegExp(`/learn/${instrument}-1-0\\d$`));
  });

  test(`${instrument}: every lesson opens, and fits the screen`, async ({ page }) => {
    test.slow();
    for (let stage = 1; stage <= stages; stage += 1) {
      await open(page, `/stages/${stage}`, { instrument });
      for (const step of await steps(page).all()) {
        const button = step.getByRole('button');
        if ((await button.count()) > 0) await button.click();
        await expect(page.locator('main a.btn-primary')).toHaveCount(1);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, (await step.textContent()) ?? '').toBeLessThanOrEqual(0);
      }
    }
  });
}

test('a fret opens by keyboard, and its button takes the focus', async ({ page }) => {
  await open(page, '/');
  await page.getByRole('button', { name: 'Tune up' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: 'Look ahead: Tune up' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/learn\/guitar-1-03$/);
});

for (const guitarHand of ['right', 'left']) {
  test(`each note sits beside the name of its lesson, ${guitarHand}-handed`, async ({ page }) => {
    const done = Array.from({ length: 6 }, (_, i) => `guitar-1-0${i + 1}`);
    await open(page, '/', { guitarHand, done });
    const sideways = page.viewportSize()!.width >= 1024;
    for (const [i, id] of done.entries()) {
      const note = (await page.locator(`[data-done="${id}"]`).boundingBox())!;
      const step = (await steps(page).nth(i).boundingBox())!;
      const apart = sideways
        ? note.x + note.width / 2 - (step.x + step.width / 2)
        : note.y + note.height / 2 - (step.y + step.height / 2);
      expect(Math.abs(apart), id).toBeLessThan(12);
    }
  });
}

test('closing a lesson goes back to its own stage', async ({ page }) => {
  await open(page, '/stages/3');
  await page.getByRole('link', { name: 'Look ahead: Down strums' }).click();
  await page.getByRole('link', { name: 'Close and go to Learn' }).click();
  await expect(heading(page)).toHaveText('First songs');
  await expect(page).toHaveURL(/\/stages\/3$/);
});

test('links from before the redesign still work', async ({ page }) => {
  await page.goto('/path');
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(heading(page)).toHaveText('First sounds');
  await page.goto('/path#stage-3');
  await expect(page).toHaveURL(/\/stages\/3$/);
  await expect(heading(page)).toHaveText('First songs');
});

test('a stage that is not written yet says so', async ({ page }) => {
  await open(page, '/stages/5', { instrument: 'piano' });
  await expect(page.getByText('Stage 5 of 5. Coming later.')).toBeVisible();
  await page.getByRole('link', { name: 'All stages' }).click();
  await page.getByRole('link', { name: /Fuller playing/ }).click();
  await expect(page).toHaveURL(/\/stages\/4$/);
});

const stage = (instrument: string, number: number, lessons: number) => [
  ...Array.from({ length: lessons }, (_, i) => `${instrument}-${number}-${String(i + 1).padStart(2, '0')}`),
  `${instrument}-${number}-check`,
];

/** Goes through the open lesson to its end. */
async function finishLesson(page: Page) {
  const finish = page.getByRole('button', { name: 'Finish' });
  while (!(await finish.isVisible())) {
    const before = await heading(page).textContent();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(heading(page)).not.toHaveText(before!);
  }
  await finish.click();
}

test.describe('coming back from a lesson', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  /** Counts the notes that land, from now on, through page changes but not reloads. */
  const countLandings = (page: Page) =>
    page.evaluate(() => {
      const seen = { landings: 0 };
      Object.assign(window, { seen });
      document.addEventListener('animationstart', ({ animationName }) => {
        if (animationName === 'land') seen.landings += 1;
      });
    });
  const landings = (page: Page) => page.evaluate(() => (window as unknown as { seen: { landings: number } }).seen.landings);

  for (const { instrument, first, second } of courses) {
    test(`${instrument}: the note lands once, and not on a reload`, async ({ page }) => {
      await open(page, '/', { instrument });
      await countLandings(page);
      await page.getByRole('link', { name: `Start: ${first}` }).click();
      await finishLesson(page);
      await expect(page.getByRole('link', { name: `Carry on: ${second}` })).toBeFocused();
      await expect(page.getByRole('status')).toHaveText('Stage 1 of 5. One of seven done.');
      await page.waitForTimeout(500); // Long enough for a second landing to start.
      expect(await landings(page)).toBe(1);

      await page.addInitScript(() => {
        document.addEventListener('animationstart', ({ animationName }) => {
          if (animationName === 'land') document.documentElement.dataset.landed = 'again';
        });
      });
      await page.reload();
      await expect(page.getByRole('button', { name: `${first} done` })).toBeVisible();
      await page.waitForTimeout(800);
      await expect(page.locator('html')).not.toHaveAttribute('data-landed');
    });
  }

  test('a tap works while the note is landing', async ({ page }) => {
    await open(page, '/learn/guitar-1-01');
    await finishLesson(page);
    await page.getByRole('button', { name: 'Tune up' }).click();
    await expect(page.getByRole('link', { name: 'Look ahead: Tune up' })).toBeFocused();
    await page.waitForTimeout(700);
    await expect(page.getByRole('link', { name: 'Look ahead: Tune up' })).toBeVisible();
  });

  test('the frets end in the same places as without movement', async ({ page }) => {
    const places = () =>
      page.locator('main [data-slide]').evaluateAll((all) =>
        all.map((item) => {
          const { x, y, width, height } = item.getBoundingClientRect();
          return [x, y, width, height].map(Math.round);
        }),
      );
    await open(page, '/');
    await page.getByRole('button', { name: 'Tune up' }).click();
    await page.getByRole('button', { name: 'Ode to Joy' }).click(); // In the middle of the first move.
    await expect
      .poll(() => page.evaluate(() => document.getAnimations().filter(({ playState }) => playState === 'running').length))
      .toBe(0);
    await page.evaluate(() => window.scrollTo(0, 0));
    const moved = await places();

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, '/');
    await page.getByRole('button', { name: 'Ode to Joy' }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await places()).toEqual(moved);
  });
});

test('finishing a stage leads to the next one', async ({ page }) => {
  const done = stage('guitar', 1, 7);
  await open(page, '/learn/guitar-1-check', { done: done.slice(0, -1) });
  for (const box of await page.getByRole('checkbox').all()) await box.check();
  await page.getByRole('button', { name: 'I am ready' }).click();
  await expect(heading(page)).toHaveText('First sounds');
  await expect(page.getByRole('status')).toHaveText('Stage 1 of 5. Done.');
  await expect(page.getByText('Stage 2. Seven lessons, then a check.')).toBeVisible();
  const start = page.getByRole('link', { name: 'Start stage 2' });
  await expect(start).toBeFocused();
  await expect(start).toBeInViewport({ ratio: 1 });
  await start.click();
  await expect(heading(page)).toHaveText('First chords');
  await expect(page.getByRole('link', { name: /^Carry on/ })).toBeVisible();
});

test('the end of the path, and of what is written, leads to songs', async ({ page }) => {
  await open(page, '/', { done: [7, 7, 11, 9, 8].flatMap((lessons, i) => stage('guitar', i + 1, lessons)) });
  await expect(page.getByText('You have finished the whole path.')).toBeVisible();
  await open(page, '/', { instrument: 'piano', done: [7, 7, 8, 7].flatMap((lessons, i) => stage('piano', i + 1, lessons)) });
  await expect(page.getByText('Stage 5. Coming later.')).toBeVisible();
  await page.getByRole('link', { name: 'Choose a song' }).click();
  await expect(heading(page)).toHaveText('Songs');
});

test.describe('all stages', () => {
  const done = [...stage('guitar', 1, 7), 'guitar-2-01', 'guitar-4-03'];

  test('shows every note, leaves the gaps, and marks the next one', async ({ page }) => {
    await open(page, '/stages', { done });
    await expect(page.getByText('9 of 42 lessons done.')).toBeVisible();
    await expect(page.locator('[data-done]')).toHaveCount(10); // Nine lessons and a check.
    await expect(page.locator('[data-done="guitar-4-03"]')).toHaveCount(1);
    await expect(page.locator('[data-next]')).toHaveAttribute('data-next', 'guitar-2-02');
    await expect(page.locator('main [aria-current]')).toContainText('First chords');
    await page.getByRole('link', { name: /First songs/ }).click();
    await expect(page).toHaveURL(/\/stages\/3$/);
    await expect(heading(page)).toHaveText('First songs');
  });

  for (const instrument of ['guitar', 'piano']) {
    test(`the whole ${instrument} course fits on a phone`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, '/stages', { instrument });
      const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
