// Service worker: shows reminder notifications and opens the review popup when one is tapped.
// v4 (bump to force browsers to pick up changes)
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const kind = data.tag || "flashcards";
  event.waitUntil(
    (async () => {
      // Close our earlier notification of the same kind, then show a brand-new one with its own tag.
      // (Re-using one tag "updates" the old notification, which macOS and others often do silently.)
      for (const n of await self.registration.getNotifications()) {
        if (n.data && n.data.kind === kind) n.close();
      }
      const due = kind === "flashcards-due";
      await self.registration.showNotification(data.title || "Flashcards", {
        body: data.body || "",
        icon: "/icon-192.png",
        badge: "/icon-192.png",
        tag: `${kind}-${Date.now()}`,
        data: { url: data.url || "/?review=1", kind },
        silent: false, // play the system notification sound (web pages can't pick a custom one)
        requireInteraction: due, // due cards stay on screen until you click or dismiss them
        vibrate: [450, 120, 450, 120, 900, 700, 450, 120, 450, 120, 900], // Android: buzz-buzz-BUZZZ ×2
        actions: due ? [{ action: "review", title: "Review now" }] : [],
      });
      // If the app is open (even in a background tab), tell it: it pops the card up and plays the loud alarm.
      for (const client of await self.clients.matchAll({ type: "window", includeUncontrolled: true })) {
        client.postMessage({ type: "push", kind });
      }
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/?review=1", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (open) {
        await open.focus();
        open.postMessage({ type: "open-review" }); // the app opens the review popup
      } else {
        await self.clients.openWindow(url);
      }
    })(),
  );
});
