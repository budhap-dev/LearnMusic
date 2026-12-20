import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { expect, test as base, type Page } from '@playwright/test';

// Follows the same rules as the real host.
const { rewrites, headers } = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
  rewrites: { source: string }[];
  headers: { headers: { key: string; value: string }[] }[];
};
const isPage = (path: string) => rewrites.some(({ source }) => new RegExp(`^${source}$`).test(path));

const types: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

/** The built app on a server of its own, which a test can turn off or give a new version. */
class Host {
  port = 0;
  version = '';
  private server: Server | undefined;

  async start() {
    this.server = createServer((request, response) => {
      const path = new URL(request.url!, 'http://localhost').pathname;
      const file = join('dist', isPage(path) ? 'index.html' : path);
      for (const { key, value } of headers.flatMap((rule) => rule.headers)) response.setHeader(key, value);
      readFile(file)
        .then((body) => {
          response.setHeader('Content-Type', types[extname(file)]!);
          response.end(path === '/sw.js' ? `${body.toString()}\n// ${this.version}` : body);
        })
        .catch(() => {
          response.statusCode = 404;
          response.end();
        });
    });
    await new Promise<void>((done) => this.server!.listen(this.port, done));
    this.port = (this.server.address() as AddressInfo).port;
  }

  async stop() {
    this.server?.closeAllConnections();
    await new Promise((done) => (this.server ? this.server.close(done) : done(undefined)));
    this.server = undefined;
  }

  url = (path: string) => `http://localhost:${this.port}${path}`;
}

const test = base.extend<{ host: Host }>({
  serviceWorkers: 'allow',
  // eslint-disable-next-line no-empty-pattern -- Playwright needs the braces
  host: async ({}, use) => {
    const host = new Host();
    await host.start();
    await use(host);
    await host.stop();
  },
});

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

async function saveApp(page: Page, host: Host) {
  await page.goto(host.url('/settings'));
  await expect(page.getByText('Pick & Keys is saved on this device')).toBeVisible();
}

test('after one visit, the whole app opens without a connection', async ({ page, host }) => {
  await saveApp(page, host);
  await host.stop();

  for (const [path, title] of [
    ['/', 'First sounds'],
    ['/stages', 'All stages'],
    ['/songs', 'Songs'],
    ['/tools', 'Tools'],
    ['/learn/guitar-1-01', /./],
    ['/songs/morning-road', 'Morning Road'],
  ] as const) {
    await page.goto(host.url(path));
    await expect(heading(page)).toHaveText(title);
  }
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByText('Next: Em', { exact: true })).toBeVisible({ timeout: 15_000 });
});

test('a full score is kept once it has been opened, and shows the notes on the lane until then', async ({ page, host }) => {
  await saveApp(page, host);
  await host.stop();
  await page.goto(host.url('/songs/ode-to-joy'));
  await expect(page.getByRole('img', { name: /^Notes in order/ })).toBeVisible();
  await expect(page.locator('.score')).toHaveCount(0);

  await host.start();
  await page.reload();
  await expect(page.locator('.score svg').first()).toBeVisible();
  await host.stop();
  await page.reload();
  await expect(page.locator('.score svg').first()).toBeVisible();
});

test('a new version waits for the student, and never interrupts a lesson', async ({ page, host }) => {
  const notice = page.getByText('A new version of Pick & Keys is ready.');
  await saveApp(page, host);
  await expect(notice).toBeHidden();

  host.version = 'newer';
  await page.goto(host.url('/learn/guitar-1-01'));
  await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting));
  await expect(notice).toBeHidden();

  await page.goto(host.url('/'));
  await expect(notice).toBeVisible();
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Update now' }).click()]);
  await expect(heading(page)).toHaveText('First sounds');
  await expect(notice).toBeHidden();
  const waiting = await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting);
  expect(waiting).toBeNull();
});

test('the security policy blocks nothing the app needs, and everything from elsewhere', async ({ page, host }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.text().includes('Content Security Policy')) problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));

  for (const path of ['/', '/stages', '/tools', '/settings', '/learn/guitar-2-01', '/lab', '/lab/listening']) {
    await page.goto(host.url(path));
    await expect(heading(page)).toBeVisible();
  }
  await page.goto(host.url('/songs/ode-to-joy'));
  await expect(page.locator('.score svg').first()).toBeVisible();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('.score .now').first()).toBeVisible({ timeout: 15_000 });
  expect(problems).toEqual([]);

  const sent = await page.evaluate(() =>
    fetch('https://example.com/').then(
      () => 'sent',
      () => 'blocked',
    ),
  );
  expect(sent).toBe('blocked');
  expect(problems.join()).toContain('Content Security Policy');
});

test('the host sends every page of the app, and says when a file is missing', async ({ request, host }) => {
  for (const path of ['/', '/path', '/stages/3', '/learn/guitar-1-01', '/songs/ode-to-joy', '/no-such-page']) {
    expect(await (await request.get(host.url(path))).text(), path).toContain('<div id="root">');
  }
  expect((await request.get(host.url('/assets/old-version.js'))).status()).toBe(404);
});

test('a page that cannot be loaded says so', async ({ page, host }) => {
  await page.route('**/assets/SongsPage-*.js', (route) => route.abort());
  await page.addInitScript(() => Object.defineProperty(navigator, 'serviceWorker', { value: undefined }));
  await page.goto(host.url('/'));
  await page.getByRole('link', { name: 'Songs', exact: true }).click();
  await expect(heading(page)).toHaveText('Something went wrong');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});
