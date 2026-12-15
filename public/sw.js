// Minimal service worker — installability only (Phase 5 resolved open
// question 6: "installable + responsive", no offline data caching, since
// caching financial data risks showing stale holdings/prices as current).
// Every fetch is passed straight through to the network; nothing is cached.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  event.respondWith(fetch(event.request));
});
