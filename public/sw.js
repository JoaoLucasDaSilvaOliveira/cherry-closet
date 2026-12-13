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
self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("push", (event) => {
  const { title, body, tag } = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      icon: "/apple192.png",
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/admin?tab=entregas"));
});
