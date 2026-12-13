// Never cache API calls, stock, photos or credentials.
const version = "cherry-offline-v2";
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(version).then((cache) => cache.add("/offline.html"))),
);
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.mode === "navigate" &&
    url.origin === location.origin &&
    (url.pathname === "/admin" || url.pathname === "/admin/")
  )
    e.respondWith(fetch(e.request).catch(() => caches.match("/offline.html")));
});
