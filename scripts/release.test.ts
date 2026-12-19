import { describe, expect, it } from 'vitest';
import { contentPolicy, offlineFiles } from './release.ts';

describe('contentPolicy', () => {
  it('allows the script inside the page by its hash, and no other', () => {
    const policy = contentPolicy('<script>one()</script><script type="module" src="/a.js"></script>');
    expect(policy).toMatch(/script-src 'self' 'sha256-[\w+/]+='(;|$)/);
    expect(policy).not.toBe(contentPolicy('<script>two()</script>'));
    expect(policy).not.toMatch(/script-src[^;]*unsafe/);
  });

  it('names no other site', () => expect(contentPolicy('')).not.toMatch(/https?:|\*/));
});

describe('offlineFiles', () => {
  it('keeps the app, and leaves large and rare files until they are used', () => {
    expect(
      offlineFiles([
        '/index.html',
        '/assets/index-abc.js',
        '/assets/engrave-abc.js',
        '/assets/Bravura-abc.woff2',
        '/assets/bricolage-grotesque-latin-wght-normal-abc.woff2',
        '/assets/bricolage-grotesque-latin-ext-wght-normal-abc.woff2',
        '/licenses/bravura.txt',
        '/robots.txt',
        '/sw.js',
      ]),
    ).toEqual([
      '/',
      '/assets/bricolage-grotesque-latin-wght-normal-abc.woff2',
      '/assets/index-abc.js',
      '/licenses/bravura.txt',
    ]);
  });
});
