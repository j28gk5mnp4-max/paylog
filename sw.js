"use strict";

const cachePrefix = "paylog-" + self.registration.scope + "-";
const cacheName = cachePrefix + "menu-backup";
const scope = new URL(self.registration.scope);
const home = new URL("index.html", scope);
const staticFiles = ["./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
const assets = new Set(staticFiles.map((file) => new URL(file, self.registration.scope).href));

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(staticFiles.map((file) => new Request(file, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;
  if (request.mode === "navigate" && (url.pathname === scope.pathname || url.pathname === home.pathname)) {
    event.respondWith(fetch(request, { cache: "no-cache" }).catch(async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(home.href)) || Response.error();
    }));
    return;
  }
  if (assets.has(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(request)) || fetch(request);
    })());
  }
});
