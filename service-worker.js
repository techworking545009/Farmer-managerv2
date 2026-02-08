const CACHE_NAME = 'agri-command-v1';

// Mandatory for PWA background features
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

// Handle notification click events
self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  notification.close();

  // Retrieve URL from notification data or fallback to dashboard
  const urlToOpen = (notification.data && notification.data.url) ? `./#${notification.data.url}` : './#/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // If a window is already open, focus it
      for (let client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      // Otherwise open a new window
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

// Handle data messages from the app
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    const { title, options } = event.data;
    // Inject persistent flags if not present
    options.requireInteraction = true;
    options.vibrate = options.vibrate || [200, 100, 200];
    
    self.registration.showNotification(title, options);
  }
});

// For Push notifications from a server (Future-proofing)
self.addEventListener('push', (event) => {
  let data = { title: 'AgriCommand Alert', body: 'New farm update available.' };
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data = { title: 'AgriCommand', body: event.data.text() };
    }
  }

  const options = {
    body: data.body,
    icon: '/logo.png',
    badge: '/logo.png',
    vibrate: [300, 100, 300],
    requireInteraction: true,
    data: data.data || { url: '/' }
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});
