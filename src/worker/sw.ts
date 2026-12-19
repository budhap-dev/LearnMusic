/// <reference lib="webworker" />

// Keeps a copy of the app on the device, so that it opens without a connection. Only
// files of the app are kept: nothing about the student is read, saved or sent here.
// scripts/release.ts fills in the list of files when the app is built.

declare const self: ServiceWorkerGlobalScope;
declare const __APP_FILES__: string[];
declare const __APP_VERSION__: string;

const PREFIX = 'learnmusic ';
const CACHE = PREFIX + __APP_VERSION__;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      // Asks the server again, so that an old copy in the browser is never mixed with new files.
      cache.addAll(__APP_FILES__.map((file) => new Request(file, { cache: 'no-cache' }))),
    ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name))),
      )
      .then(() => self.clients.claim()),
  );
});

// A new version waits until every tab is closed, or until the student asks for it.
// Swapping files under an open lesson could break it.
self.addEventListener('message', (event) => {
  if (event.data === 'update') void self.skipWaiting();
});

/** Large or rare files, such as the score library, are kept the first time they are used. */
async function fetchAndKeep(request: Request): Promise<Response> {
  const response = await fetch(request);
  const isPage = response.headers.get('content-type')?.includes('text/html');
  // Some hosts answer with the app's page when a file is missing. Never keep that as a script.
  if (response.ok && !isPage && new URL(request.url).pathname.startsWith('/assets/')) {
    const copy = response.clone();
    await caches.open(CACHE).then((cache) => cache.put(request, copy));
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Every page of the app is the same file. Addresses with a dot are files of their own.
  const isPage = request.mode === 'navigate' && !url.pathname.includes('.');
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(isPage ? '/' : request, { ignoreVary: true }))
      .then((kept) => kept ?? fetchAndKeep(request)),
  );
});
