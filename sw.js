// Service Worker for Mobile Web Notifications & Background Sync
self.addEventListener('install', (event) => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
    let payload = {};
    if (event.data) {
        try {
            payload = event.data.json();
        } catch (_) {
            payload = { body: event.data.text() };
        }
    }
    const code = payload.code || '';
    const title = payload.title || (code ? `🍄 Pikmin 驗證碼：${code}` : '🍄 Pikmin 通知');
    const options = {
        body: payload.body || (code ? `驗證碼：${code}（點此返回遊戲或複製）` : '收到新通知'),
        icon: 'https://cdn-icons-png.flaticon.com/512/888/888879.png',
        badge: 'https://cdn-icons-png.flaticon.com/512/888/888879.png',
        tag: 'pikmin-code-' + (code || Date.now()),
        renotify: true,
        requireInteraction: true,
        vibrate: [200, 100, 200, 100, 200],
        data: {
            code: code,
            url: payload.url || 'https://pikminbloom.onelink.me/pWSt/73s4bj4n'
        }
    };
    event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function(event) {
    event.notification.close();
    const data = event.notification.data || {};
    const urlToOpen = data.url || 'https://pikminbloom.onelink.me/pWSt/73s4bj4n';

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clientList) {
            for (let i = 0; i < clientList.length; i++) {
                let client = clientList[i];
                if ('focus' in client) {
                    client.postMessage({ type: 'COPY_CODE', code: data.code });
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow(urlToOpen);
            }
        })
    );
});
