// 442 PRINT 서비스 워커 (v0.9.1): 홈 화면 앱 설치 조건을 맞추기 위한 최소 구현입니다.
// 페이지·데이터를 저장(캐시)하지 않으므로 오래된 화면이 남는 일이 없습니다.
// 화면 이동(navigate)만 거치고, 인터넷이 끊겼을 때 안내 문구만 보여 줍니다. API·결제·이미지 요청은 건드리지 않습니다.
const OFFLINE = '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>연결 없음</title>'
  + '<body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#050505;color:#ececec;font:16px/1.7 system-ui,sans-serif;text-align:center;padding:24px">'
  + '<div><b style="font-size:18px">인터넷에 연결되어 있지 않습니다</b><p style="color:#8b9098">연결을 확인한 뒤 다시 열어 주세요.</p></div></body></html>';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(
    fetch(event.request).catch(() => new Response(OFFLINE, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })),
  );
});
