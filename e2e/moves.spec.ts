import { expect, test, type Page } from '@playwright/test';
import { recordSounds } from './sounds.ts';

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

/** Finished as of a date, through the file that Settings can open. */
async function addProgress(page: Page, done: string[], completedAt = '2026-12-01T10:00:00.000Z') {
  await page.goto('/settings');
  await page.locator('input[type=file]').setInputFiles({
    name: 'progress.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({ app: 'LearnMusic', version: 1, progress: done.map((lessonId) => ({ lessonId, completedAt })) }),
    ),
  });
  await expect(page.getByRole('status')).toContainText('Added');
}

const lessons = (instrument: string, stage: number, count: number) =>
  Array.from({ length: count }, (_, i) => `${instrument}-${stage}-0${i + 1}`);

const prefer = (page: Page, preferences: Record<string, string>) =>
  page.evaluate((value) => localStorage.setItem('learnmusic:preferences', JSON.stringify(value)), preferences);

/** Writes down what moves from now on, through page changes but not reloads. */
const watch = (page: Page) =>
  page.evaluate(() => {
    const seen = { properties: new Set<string>(), steps: [] as string[], pieces: 0, animations: new Set<Animation>(), endless: 0 };
    Object.assign(window, { seen });
    requestAnimationFrame(function look() {
      requestAnimationFrame(look);
      for (const animation of document.getAnimations()) {
        // Colour changes of the browser's own controls are not ours.
        if (seen.animations.has(animation) || !(animation.effect instanceof KeyframeEffect)) continue;
        seen.animations.add(animation);
        const { endTime } = animation.effect.getComputedTiming();
        if (Number(endTime) > 5000) seen.endless += 1;
        for (const frame of animation.effect.getKeyframes()) {
          for (const name of Object.keys(frame)) {
            if (!['offset', 'computedOffset', 'easing', 'composite'].includes(name)) seen.properties.add(name);
          }
        }
      }
      seen.pieces = Math.max(seen.pieces, document.querySelectorAll('[data-piece]').length);
      const step =
        document.querySelector<SVGElement>('[data-sounding]')?.dataset.done ??
        document.querySelector<SVGElement>('[data-picture] [data-active]')?.dataset.note;
      if (step && seen.steps.at(-1) !== step) seen.steps.push(step);
    });
  });

const seen = (page: Page) =>
  page.evaluate(() => {
    const all = (window as unknown as { seen: { properties: Set<string>; steps: string[]; pieces: number; endless: number; animations: Set<Animation> } }).seen;
    return { properties: [...all.properties].sort(), steps: all.steps, pieces: all.pieces, endless: all.endless, count: all.animations.size };
  });

async function finishCheck(page: Page, id: string) {
  await page.goto(`/learn/${id}`);
  await expect(page.getByRole('checkbox').first()).toBeVisible();
  for (const box of await page.getByRole('checkbox').all()) await box.check();
  await watch(page);
  await page.getByRole('button', { name: 'I am ready' }).click();
}

const stages = [
  { instrument: 'guitar', order: [...lessons('guitar', 1, 7), 'guitar-1-check'] },
  { instrument: 'piano', order: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'] },
];

for (const { instrument, order } of stages) {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test.describe(`${instrument}, motion: ${reducedMotion}`, () => {
      test.use({ contextOptions: { reducedMotion } });

      test('the end of a stage plays its tune, lighting each note in turn', async ({ page }) => {
        await recordSounds(page);
        await addProgress(page, lessons(instrument, 1, 7));
        await prefer(page, { instrument, guitarPalette: 'jazz', pianoPalette: 'jazz' });
        await finishCheck(page, `${instrument}-1-check`);
        await expect.poll(async () => (await seen(page)).steps, { timeout: 8000 }).toEqual(order);

        // Every note is on the audio clock, evenly spaced, and the last one starts inside 1.5 seconds.
        const at = await page.evaluate(() => window.started.map((sound) => sound.at));
        expect(at).toHaveLength(8);
        at.slice(1).forEach((time, i) => expect(time - at[i]!).toBeCloseTo(0.15, 3));
        await expect(page.locator('[data-sounding]')).toHaveCount(0);

        if (reducedMotion === 'reduce') {
          await page.waitForTimeout(600);
          expect((await seen(page)).pieces).toBe(0);
          return;
        }
        await expect.poll(async () => (await seen(page)).pieces).toBe(11);
        await expect(page.locator('[data-piece]')).toHaveCount(0, { timeout: 3500 });

        await page.reload();
        await watch(page);
        await expect(heading(page)).toHaveText('First sounds');
        await page.waitForTimeout(1500);
        expect(await page.evaluate(() => window.started)).toEqual([]);
        expect((await seen(page)).steps).toEqual([]);
      });
    });
  }
}

test('a tap cuts the tune short', async ({ page }) => {
  await addProgress(page, lessons('guitar', 1, 7));
  await finishCheck(page, 'guitar-1-check');
  await expect(page.locator('[data-sounding]')).toHaveCount(1, { timeout: 4000 });
  await page.getByRole('button', { name: 'Tune up done' }).click();
  await expect(page.getByRole('link', { name: 'Play it again: Tune up' })).toBeFocused();
  await expect(page.locator('[data-sounding]')).toHaveCount(0);
  await page.waitForTimeout(1800);
  expect((await seen(page)).steps.length).toBeLessThan(8);
  await expect(page.locator('[data-piece]')).toHaveCount(0);
});

test('a stage still ends where there can be no sound', async ({ page }) => {
  await page.addInitScript(() => {
    window.AudioContext = class {
      constructor() {
        throw new Error('No sound here');
      }
    } as unknown as typeof AudioContext;
  });
  await addProgress(page, lessons('guitar', 1, 7));
  await prefer(page, { guitarPalette: 'folk' });
  await finishCheck(page, 'guitar-1-check');
  await expect(page.getByRole('link', { name: 'Start stage 2' })).toBeFocused();
  await expect.poll(async () => (await seen(page)).pieces).toBe(16);
});

const themes = ['Jazz club', 'Concert hall', 'Synthwave', 'Campfire', 'Record shop', 'Surf'];

for (const instrument of ['Guitar', 'Piano']) {
  test(`${instrument}: each theme moves once when chosen, with transform and opacity only`, async ({ page }) => {
    test.slow();
    await page.goto('/settings');
    await page.getByRole('radio', { name: instrument }).check();
    await watch(page);
    // Starts with a theme that is neither instrument's own.
    for (const name of [...themes, 'Concert hall']) {
      const before = (await seen(page)).count;
      await page.getByRole('radio', { name }).check();
      await expect.poll(async () => (await seen(page)).count).toBeGreaterThan(before);
      await expect.poll(() => page.evaluate(() => document.getAnimations().length), { timeout: 5000 }).toBe(0);
      await expect(page.locator('[data-piece]')).toHaveCount(0);
      await expect(page.locator('.paint-layer')).toHaveCount(0);
    }
    const all = await seen(page);
    expect(all.properties).toEqual(['opacity', 'transform']);
    expect(all.pieces).toBeLessThanOrEqual(16);
    expect(all.endless).toBe(0);
  });
}

test('the paint grows behind the page, and the next tap works at once', async ({ page }) => {
  await page.goto('/settings');
  // Slow enough to tap in the middle.
  await page.evaluate(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with its own `this` below
    const { animate } = Element.prototype;
    Element.prototype.animate = function (frames, options) {
      return animate.call(this, frames, typeof options === 'object' ? { ...options, duration: 3000 } : options);
    };
  });
  await page.getByRole('radio', { name: 'Jazz club' }).check();
  await expect(page.locator('.paint-circle')).toHaveCount(1);
  await page.getByRole('radio', { name: 'Campfire' }).check();
  await expect(page.locator('.paint-circle')).toHaveCount(1);
  await page.getByRole('radio', { name: 'Piano' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'hall');
  await expect(page.locator('.ghost')).toHaveCount(1);
  await page.getByRole('link', { name: 'Songs', exact: true }).click();
  await expect(heading(page)).toHaveText('Songs');
  await expect(page.locator('.paint-layer, .ghost')).toHaveCount(0, { timeout: 5000 });
});

for (const instrument of ['guitar', 'piano']) {
  test(`${instrument}: the neck zooms between a stage and the whole course, and lands in place`, async ({ page }) => {
    await page.goto('/settings');
    await prefer(page, { instrument });
    const places = () =>
      page.locator('[data-picture] svg').evaluateAll((all) =>
        all.map((item) => {
          const { x, y, width, height } = item.getBoundingClientRect();
          return [x, y, width, height].map(Math.round);
        }),
      );
    const quiet = () => expect.poll(() => page.evaluate(() => document.getAnimations().length), { timeout: 6000 }).toBe(0);
    await page.goto('/stages');
    await expect(heading(page)).toHaveText('All stages');
    await quiet();
    const course = await places();
    await page.goto('/');
    await expect(heading(page)).toHaveText('First sounds');
    await quiet();
    const stage = await places();

    await watch(page);
    await page.getByRole('link', { name: 'All stages' }).click();
    await expect(heading(page)).toHaveText('All stages');
    await expect(page.locator('.ghost')).toHaveCount(1);
    await quiet();
    await expect(page.locator('.ghost')).toHaveCount(0);
    expect(await places()).toEqual(course);

    await page.getByRole('link', { name: /First sounds/ }).click();
    await expect(heading(page)).toHaveText('First sounds');
    await expect(page.locator('.ghost')).toHaveCount(1);
    await quiet();
    expect(await places()).toEqual(stage);
    expect((await seen(page)).properties).toEqual(['opacity', 'transform']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('the strings ring and the drawings move once in a visit', async ({ page }) => {
  const moving = (selector: string) =>
    page.locator(selector).evaluateAll((all) => all.filter((item) => item.getAnimations().length > 0).length);
  await page.goto('/');
  await expect.poll(() => moving('[data-string]')).toBeGreaterThan(0);
  expect(await moving('.backdrop .decor')).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => document.getAnimations().length), { timeout: 5000 }).toBe(0);

  await page.getByRole('link', { name: 'Songs', exact: true }).click();
  await expect(heading(page)).toHaveText('Songs');
  await page.getByRole('link', { name: 'Learn', exact: true }).click();
  await expect(heading(page)).toHaveText('First sounds');
  expect(await moving('[data-string]')).toBe(0);
  expect(await moving('.backdrop .decor')).toBe(0);
});

test('a chord learned since the last time fills in on the Songs page, once', async ({ page }) => {
  const filling = page.locator('.animate-fill-in');
  await page.goto('/songs');
  await expect(page.getByRole('link', { name: /Yellow.*G, still to learn/ })).toBeVisible();
  await expect(filling).toHaveCount(0);

  await addProgress(page, ['guitar-2-02'], new Date(Date.now() + 1000).toISOString());
  await page.waitForTimeout(1100);
  await page.goto('/songs');
  await expect(page.getByRole('link', { name: /Yellow.*G, learned.*D, still to learn/ })).toBeVisible();
  // G, in each song that has it.
  expect(await filling.count()).toBeGreaterThan(1);
  expect(new Set(await filling.allTextContents())).toEqual(new Set(['G']));

  await page.reload();
  await expect(page.getByRole('link', { name: /Yellow.*G, learned/ })).toBeVisible();
  await expect(filling).toHaveCount(0);
});

test('with reduced motion nothing moves, and everything still changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/settings');
  await watch(page);
  await page.getByRole('radio', { name: 'Synthwave' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'synth');
  await page.getByRole('radio', { name: 'Piano' }).check();
  await page.getByRole('link', { name: 'Learn', exact: true }).click();
  await page.getByRole('link', { name: 'All stages' }).click();
  await expect(heading(page)).toHaveText('All stages');
  await page.getByRole('link', { name: /First chords/ }).click();
  await expect(heading(page)).toHaveText('First chords');
  await page.waitForTimeout(300);
  const { count, pieces } = await seen(page);
  expect({ count, pieces }).toEqual({ count: 0, pieces: 0 });
  await expect(page.locator('.paint-layer, .ghost')).toHaveCount(0);
});
