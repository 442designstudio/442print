// Pages Functions 공통: 응답 만들기. (NextResponse 대신 표준 Response 를 씁니다)
import { setEnv } from '../../lib/runtimeEnv.js';

export const NO_STORE = { 'Cache-Control': 'no-store' };
export const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...NO_STORE, 'Content-Type': 'application/json; charset=utf-8' } });
export const redirect = (url) => new Response(null, { status: 302, headers: { ...NO_STORE, Location: url } });
export const notAllowed = (allow) => new Response(JSON.stringify({ ok: false, message: '허용되지 않는 요청 방식입니다.' }), { status: 405, headers: { ...NO_STORE, Allow: allow, 'Content-Type': 'application/json; charset=utf-8' } });

// 각 함수의 맨 앞에서 호출: 이 배포의 환경 변수를 lib 코드가 읽을 수 있게 합니다.
export const useEnv = (context) => setEnv(context.env);
