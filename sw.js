"use strict";

const CACHE_PREFIX = "habit-tracker:" + self.registration.scope + ":";
const CACHE_NAME = CACHE_PREFIX + "v2";
const stateURL = new URL("./.cache-state", self.registration.scope).href;
const snapshotName = (slot) => CACHE_NAME + ":" + slot;
const APP_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./sw.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./README.md",
  "./LICENSE",
];
const urls = new Set(APP_FILES.map((path) => new URL(path, self.registration.scope).href));
const home = new URL("./index.html", self.registration.scope).href;
let refresh;
let promotion;

async function readCacheState() {
  const response = await caches.match(stateURL, { cacheName: CACHE_NAME });
  return response ? response.json() : { active: 0, pending: false };
}

async function writeCacheState(state) {
  const cache = await caches.open(CACHE_NAME);
  await cache.put(stateURL, Response.json(state));
}

async function sameBody(previous, next) {
  if (!previous) return false;
  const [before, after] = (await Promise.all([previous.arrayBuffer(), next.arrayBuffer()]))
    .map((body) => new Uint8Array(body));
  return before.length === after.length && before.every((byte, i) => byte === after[i]);
}

async function refreshApp() {
  const { active, pending } = await readCacheState();
  if (pending) return;

  const current = await caches.open(snapshotName(active));
  const files = await Promise.all([...urls].map(async (url) => {
    const response = await fetch(url, { cache: "no-cache" });
    if (!response.ok) throw new Error("Couldn’t refresh " + url);
    const unchanged = await sameBody(await current.match(url), response.clone());
    return { url, response, unchanged };
  }));
  if (files.every(({ unchanged }) => unchanged)) return;

  // Publish only after the entire snapshot has been saved. The active cache stays readable.
  const staged = await caches.open(snapshotName(1 - active));
  await Promise.all(files.map(({ url, response }) => staged.put(url, response)));
  await writeCacheState({ active, pending: true });
  const clients = await self.clients.matchAll({ type: "window" });
  for (const client of clients) client.postMessage("update-available");
}

async function activateUpdate() {
  const { active, pending } = await readCacheState();
  if (pending) await writeCacheState({ active: 1 - active, pending: false });
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const state = await caches.match(stateURL, { cacheName: CACHE_NAME });
    if (!state) {
      const cache = await caches.open(snapshotName(0));
      await cache.addAll([...urls].map((url) => new Request(url, { cache: "reload" })));
      await writeCacheState({ active: 0, pending: false });
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) &&
      ![CACHE_NAME, snapshotName(0), snapshotName(1)].includes(key))
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  url.search = "";
  if (!urls.has(url.href)) return;

  const key = request.mode === "navigate" && url.href === self.registration.scope ? home : url.href;
  const cached = readCacheState().then(({ active }) => {
    return caches.match(key, { cacheName: snapshotName(active) });
  }).catch(() => undefined);
  event.respondWith(cached.then((response) => response || fetch(request, { cache: "no-cache" })));

  if (request.mode === "navigate") {
    // One background check per launch refreshes the whole app together.
    refresh ??= refreshApp().catch(() => {}).finally(() => { refresh = undefined; });
    event.waitUntil(refresh);
  }
});

self.addEventListener("message", (event) => {
  if (event.data === "check-update") {
    event.waitUntil(readCacheState().then(({ pending }) => {
      if (pending) event.source.postMessage("update-available");
    }));
  } else if (event.data === "activate-update") {
    promotion ??= activateUpdate().finally(() => { promotion = undefined; });
    event.waitUntil(promotion.then(
      () => event.source.postMessage("update-activated"),
      () => event.source.postMessage("update-failed"),
    ));
  }
});
