self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const tabs = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const studyTab = tabs.find(
        (tab) => new URL(tab.url).origin === self.location.origin,
      );
      if (studyTab) return studyTab.focus();
      return self.clients.openWindow("/#dashboard");
    })(),
  );
});

self.addEventListener("push", event => {
  event.waitUntil(self.registration.showNotification("Time for Japanese", {
    body: "Open your Kotoba desk for today’s practice.",
    icon: "/assets/mark.svg",
    tag: "myjp-daily-reminder",
  }));
});

const deskCache = "myjp-static-v1";
const shell = [
  "/", "/index.html", "/style.css", "/content.js", "/icons.js", "/landscape.js",
  "/beginner.js", "/app.js", "/account.js", "/assets/mark.svg",
  "/assets/dm-sans.woff", "/assets/hero.webp", "/assets/hero-yoru.webp",
];
const optional = ["/cloud-config.js", "/vendor/supabase.js"];
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(deskCache);
    await cache.addAll(shell);
    await Promise.allSettled(optional.map(path => cache.add(path)));
  })());
});
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin ||
      ![...shell, ...optional].includes(url.pathname) || url.search) return;
  event.respondWith((async () => {
    const cache = await caches.open(deskCache);
    try {
      const response = await fetch(event.request);
      if (response.ok) await cache.put(event.request, response.clone());
      return response;
    } catch (error) {
      const cached = await cache.match(event.request);
      if (cached) return cached;
      throw error;
    }
  })());
});
