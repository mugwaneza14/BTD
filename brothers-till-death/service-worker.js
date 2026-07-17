/* ============================================================
   BROTHERS TILL DEATH (BTD) - SERVICE WORKER
   ------------------------------------------------------------
   1. Caches the app shell (HTML/CSS/JS/images) the first time
      someone visits, so on every visit after that the site loads
      from the phone/computer instead of downloading everything
      again — this is the "Data Saver" behaviour: much less data
      used, and the app opens fast even on a weak connection.
   2. Lets the page ask the service worker to show a notification
      (used for new chat messages) — this works even if the BTD
      tab/app is in the background.
   ============================================================ */

const CACHE_NAME = 'btd-cache-v2';
const APP_SHELL = [
    './',
    'index.html',
    'gallery.html',
    'chat.html',
    'login.html',
    'registration.html',
    'cms.html',
    'css/style.css',
    'css/cms.css',
    'css/priston.css',
    'js/main.js',
    'js/translate.js',
    'js/auth.js',
    'js/chat.js',
    'js/cms.js',
    'js/pwa.js',
    'js/splash.js',
    'js/settings.js',
    'js/priston-ai.js',
    'manifest.json',
    'images/logo.jpeg',
    'images/icon-192.png',
    'images/icon-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        )
    );
    self.clients.claim();
});

// Data-saver strategy: try the network first (so content stays fresh),
// fall back to the cached copy if there's no connection or it's slow to fail.
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    event.respondWith(
        fetch(event.request)
            .then((response) => {
                const copy = response.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
                return response;
            })
            .catch(() => caches.match(event.request))
    );
});

// The page (chat.js) sends a message here whenever a new chat message
// arrives, so we can show a system notification for it.
self.addEventListener('message', (event) => {
    const data = event.data || {};
    if (data.type === 'BTD_NEW_MESSAGE') {
        self.registration.showNotification(data.title || 'Brothers Till Death', {
            body: data.body || 'You have a new message.',
            icon: 'images/icon-192.png',
            badge: 'images/icon-192.png',
            tag: 'btd-chat',
            renotify: true,
            data: { url: data.url || 'chat.html' }
        });
    }
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const url = (event.notification.data && event.notification.data.url) || 'chat.html';
    event.waitUntil(
        self.clients.matchAll({ type: 'window' }).then((clientsArr) => {
            for (const client of clientsArr) {
                if (client.url.includes(url) && 'focus' in client) return client.focus();
            }
            if (self.clients.openWindow) return self.clients.openWindow(url);
        })
    );
});
