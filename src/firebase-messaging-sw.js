/*
 * Service worker for browser push notifications (Firebase Cloud Messaging).
 * The backend sends data-only messages: { title, body, link, type }.
 * - A visible tab of the app gets the message instead (it refreshes the bell and shows a toast).
 * - Otherwise a system notification is shown; clicking it opens the linked page.
 * Uses the standard Push API, so no Firebase script is loaded here.
 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

const appWindows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });

self.addEventListener('push', event => {
  let data = {};
  try {
    const json = event.data ? event.data.json() : {};
    data = json.data || json.notification || json;
  } catch (error) { /* Not JSON: ignore. */ }
  if (!data.title) return;

  event.waitUntil(appWindows().then(windows => {
    const visible = windows.filter(win => win.visibilityState === 'visible');
    if (visible.length) {
      visible.forEach(win => win.postMessage({ source: 'app-push', action: 'received', ...data }));
      return undefined;
    }
    return self.registration.showNotification(data.title, {
      body: data.body || '',
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: data.type || 'general',
      renotify: true,
      data: { link: data.link || '/' }
    });
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || '/';
  event.waitUntil(appWindows().then(windows => {
    const win = windows[0];
    if (win) {
      // The open tab navigates inside the app (keeps the session and avoids a reload).
      win.postMessage({ source: 'app-push', action: 'open', link });
      return win.focus();
    }
    return self.clients.openWindow(link);
  }));
});
