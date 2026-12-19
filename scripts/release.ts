import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { Plugin } from 'vite';

// Two additions to the built app: a security policy, and the list of files to keep offline.

const hash = (text: string | Buffer, length?: number) =>
  createHash('sha256').update(text).digest('hex').slice(0, length);

/**
 * Allows scripts, sounds and requests only from the app itself, so nothing can be loaded
 * from, or sent to, anywhere else. It is inside the page, so it works on any host.
 */
export function contentPolicy(html: string): string {
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    ([, code]) => `'sha256-${createHash('sha256').update(code!).digest('base64')}'`,
  );
  return [
    "default-src 'self'",
    ["script-src 'self'", ...inline].join(' '),
    // alphaTab adds a style element, and diagrams use style attributes.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    // Tone.js keeps its clock in a small worker that it makes itself.
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
}

/** Large or rare files. The service worker keeps these when they are first used. */
const onlyWhenUsed = /engrave|Bravura|latin-ext|vietnamese|LabPage/;
/** Read by search engines, or by the browser as the service worker itself. */
const notPartOfTheApp = /^\/(sw|robots)\.(js|txt)$/;

/** The addresses to keep offline, from the names of the built files. */
export const offlineFiles = (files: string[]) =>
  files
    .filter((file) => !onlyWhenUsed.test(file) && !notPartOfTheApp.test(file))
    .map((file) => (file === '/index.html' ? '/' : file))
    .sort();

export function release(): Plugin {
  let out = 'dist';
  return {
    name: 'learnmusic-release',
    apply: 'build',
    configResolved(config) {
      out = join(config.root, config.build.outDir);
    },
    transformIndexHtml: {
      order: 'post',
      handler: (html) => [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: contentPolicy(html) },
          injectTo: 'head-prepend',
        },
      ],
    },
    closeBundle() {
      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => `/${relative(out, join(entry.parentPath, entry.name)).split(sep).join('/')}`);
      const keep = offlineFiles(files);
      const contents = files.filter((file) => file !== '/sw.js').sort().map((file) => file + hash(readFileSync(join(out, file))));
      const worker = join(out, 'sw.js');
      writeFileSync(
        worker,
        readFileSync(worker, 'utf8')
          .replaceAll('__APP_FILES__', JSON.stringify(keep))
          .replaceAll('__APP_VERSION__', JSON.stringify(hash(contents.join('\n'), 12))),
      );
    },
  };
}
