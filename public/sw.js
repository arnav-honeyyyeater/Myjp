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
