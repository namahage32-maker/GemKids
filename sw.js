/* =========================================================================
 * GemKids Service Worker (sw.js)
 * ========================================================================= */

const CACHE_VERSION = 'gemkids-cache-v0.4';

// 初回アクセス時に必ずキャッシュしておく基本ファイルリスト
const CORE_ASSETS = [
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
  './assets/images/icons/icon.svg',
  './assets/images/title.png'
];

// 1. インストール処理（基本ファイルのキャッシュ）
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      await Promise.allSettled(
        CORE_ASSETS.map((url) =>
          fetch(url)
            .then((res) => {
              if (res && res.status === 200) return cache.put(url, res);
            })
            .catch(() => {})
        )
      );
    }).then(() => self.skipWaiting())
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
    }).then(() => self.clients.claim())
  );
});

// 3. 画面側から送られた画像・音声リストを自動キャッシュする処理
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CACHE_MEDIA_URLS' && Array.isArray(event.data.urls)) {
    event.waitUntil(
      caches.open(CACHE_VERSION).then(async (cache) => {
        await Promise.allSettled(
          event.data.urls.map(async (url) => {
            const hit = await cache.match(url, { ignoreSearch: true });
            if (!hit) {
              const res = await fetch(url);
              if (res && res.status === 200) {
                await cache.put(url, res);
              }
            }
          })
        );
      })
    );
  }
});

// 音声ファイル等のRangeリクエスト（部分読み込み）をキャッシュから返す補助関数
async function buildRangeResponse(cachedResponse, rangeHeader) {
  const arrayBuffer = await cachedResponse.arrayBuffer();
  const totalBytes = arrayBuffer.byteLength;
  const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
  if (!match) return cachedResponse;

  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), totalBytes - 1) : totalBytes - 1;
  if (start >= totalBytes || start > end) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${totalBytes}` }
    });
  }

  const sliced = arrayBuffer.slice(start, end + 1);
  return new Response(sliced, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': cachedResponse.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${totalBytes}`,
      'Content-Length': String(sliced.byteLength)
    }
  });
}

// 4. 通信フック処理（キャッシュ優先＋裏側で最新化）
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const rangeHeader = event.request.headers.get('range');

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
      if (cachedResponse && rangeHeader) {
        return buildRangeResponse(cachedResponse, rangeHeader);
      }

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
        .catch(() => null);

      return cachedResponse || fetchPromise;
    })
  );
});