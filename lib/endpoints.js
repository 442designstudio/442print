// 외부 서비스 주소. 평소에는 공식 주소를 그대로 씁니다.
// 환경 변수 TOSS_API_BASE 등은 "자동 시험 전용"(가짜 서버로 돌려 결제 검증 흐름을 시험할 때)이며 운영에는 넣지 않습니다.
import { env } from './runtimeEnv.js';
const base = (key, dflt) => String(env()[key] || '').trim().replace(/\/+$/, '') || dflt;
export const tossApi = () => base('TOSS_API_BASE', 'https://api.tosspayments.com');
export const resendApi = () => base('RESEND_API_BASE', 'https://api.resend.com');
export const kakaoApi = () => base('KAKAO_API_BASE', 'https://kapi.kakao.com');
export const kakaoAuth = () => base('KAKAO_AUTH_BASE', 'https://kauth.kakao.com');
export const turnstileApi = () => base('TURNSTILE_API_BASE', 'https://challenges.cloudflare.com');
