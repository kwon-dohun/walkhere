/* WalkHere 간단 서비스 워커: 네트워크 우선, 실패 시 캐시 폴백 (동일 출처 GET 만) */
const CACHE_NAME = 'walkhere-v2';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // 지도 타일, Supabase 등 외부 요청은 건드리지 않습니다.
  if (url.origin !== self.location.origin) return;
  // 운영자 /admin 화면과 /api/ 응답(제보·요청 개인 데이터 포함)은 절대 캐시하지 않습니다.
  if (url.pathname === '/admin' || url.pathname.startsWith('/admin/') || url.pathname.startsWith('/api/')) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => cached || caches.match('/ko') || Response.error()),
      ),
  );
});
