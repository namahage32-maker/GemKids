/* =========================================================================
 * GemKids Service Worker (sw.js)
 * ========================================================================= */

const CACHE_VERSION = 'gemkids-cache-v0.3';

// 初回アクセス時に必ずキャッシュしておく基本ファイルリスト
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/data/questions.js',
  './js/data/generators.js',
  './js/data/monsters.js',
  './js/data/items.js',
  './js/core/audio.js',
  './js/core/save.js',
  './js/core/ui.js',
  './js/core/battle.js',
  './assets/images/icons/icon-192.png',
  './assets/images/icons/icon-512.png',
  './assets/images/icons/icon.svg'
];

// 1. インストール処理（基本ファイルのキャッシュ）
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS);
    }).then(() => {
      return self.skipWaiting();
    })
  );
});

// 2. 有効化処理（古いバージョンのキャッシュを自動削除）
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_VERSION) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// 3. 通信フック処理（Stale-While-Revalidate + 動的キャッシュ）
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (
            networkResponse &&
            (networkResponse.status === 200 || networkResponse.type === 'opaque')
          ) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_VERSION).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          return null;
        });

      return cachedResponse || fetchPromise;
    })
  );
});