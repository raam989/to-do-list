// Service worker: lets the app open without internet.
// Strategy: network first (updates show up immediately), cached copy when offline or slow.
// When a file is added to the app, add it to FILES and bump the CACHE version.

const CACHE = "todolist-v10";
const NETWORK_TIMEOUT = 4000;

const FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/app.css",
  "js/app.js",
  "js/backup-view.js",
  "js/backup.js",
  "js/db.js",
  "js/history-view.js",
  "js/i18n.js",
  "js/image.js",
  "js/notices.js",
  "js/photo-viewer.js",
  "js/pwa.js",
  "js/settings-view.js",
  "js/settings.js",
  "js/swipe.js",
  "js/tasks.js",
  "js/theme.js",
  "js/toast.js",
  "js/ui.js",
  "js/version.js",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms));
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    // no-cache: ask the server whether there is a newer version (don't use the HTTP cache blindly).
    const response = await Promise.race([fetch(request, { cache: "no-cache" }), timeout(NETWORK_TIMEOUT)]);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached =
      (await cache.match(request, { ignoreSearch: true })) ||
      (request.mode === "navigate" ? await cache.match("./") : undefined);
    return cached || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(networkFirst(request));
});
