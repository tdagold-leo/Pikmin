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
    const sidToken = payload.sidToken || '';
    const title = payload.title || (code ? `🍄 Pikmin 驗證碼：${code}` : '🍄 Pikmin 通知');
    const options = {
        body: payload.body || (code ? `驗證碼：${code}（點此返回遊戲或複製）` : '收到新通知'),
        icon: 'img/icon-192.png',
        badge: 'img/icon-192.png',
        tag: 'pikmin-code-' + (code || Date.now()),
        renotify: true,
        requireInteraction: true,
        vibrate: [200, 100, 200, 100, 200],
        data: {
            code: code,
            sidToken: sidToken,
            url: payload.url || 'https://pikminbloom.onelink.me/pWSt/73s4bj4n'
        }
    };
    const tasks = [self.registration.showNotification(title, options)];
    if (code) {
        // 同步寫入 Cache Storage 供網頁喚醒/重載時立即讀取，避免顯示「等待超時」
        tasks.push(
            caches.open('pikmin-push-state').then(cache =>
                cache.put(
                    '/__pikmin_last_push__',
                    new Response(JSON.stringify({ code, sidToken, time: Date.now() }), {
                        headers: { 'Content-Type': 'application/json' }
                    })
                )
            ).catch(() => {})
        );
        // 若網頁仍在背景存活，即時透過 postMessage 通知頁面更新狀態
        tasks.push(
            clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
                for (const client of clientList) {
                    client.postMessage({ type: 'PUSH_CODE_RECEIVED', code, sidToken });
                }
            }).catch(() => {})
        );
    }
    event.waitUntil(Promise.all(tasks));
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
