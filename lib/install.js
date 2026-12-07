'use client';
// 홈 화면 추가(앱처럼 쓰기) 도우미: 기기 판별, 안드로이드 설치 버튼, 안내 카드를 띄울 시점 판단.
import { useEffect, useState } from 'react';

// ───────── 기기 판별(순수 함수: 시험하기 쉽게 값을 넘겨받음) ─────────
export function detectEnv({ ua = '', platform = '', touch = 0, standalone = false } = {}) {
  const ios = /iPad|iPhone|iPod/.test(ua) || (platform === 'MacIntel' && touch > 1);
  const android = /Android/i.test(ua);
  const kakao = /KAKAOTALK/i.test(ua);
  // 앱 안 브라우저(카카오톡·네이버·인스타·페이스북·라인·안드로이드 웹뷰)에서는 홈 화면 추가가 안 됩니다.
  // 아이폰은 진짜 사파리·크롬 UA 에만 "Safari/" 가 들어 있어서, 없으면 앱 안 브라우저로 봅니다.
  const inApp = kakao || /NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|; wv\)/i.test(ua) || (ios && !/Safari\//.test(ua));
  return { ios, android, kakao, inApp, standalone, mobile: ios || android };
}

// ───────── 안내 카드를 띄울 시점(순수 함수) ─────────
export const todayKo = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// 고객 화면: 견적 입력·맞춤 주문·결제 화면에서는 띄우지 않습니다.
export const CUSTOMER_SKIP = ['/p/', '/custom', '/pay'];
export const CUSTOMER_MIN_VISITS = 3;      // 3번째 방문부터
export const CUSTOMER_REST_DAYS = 30;      // 닫으면 30일 쉼
export const CUSTOMER_MAX_CLOSES = 2;      // 두 번 닫으면 더 이상 안 띄움
export function customerShouldShow(st, path, now = Date.now()) {
  if (CUSTOMER_SKIP.some((s) => path.startsWith(s))) return false;
  return st.visits >= CUSTOMER_MIN_VISITS && st.closes < CUSTOMER_MAX_CLOSES && now > st.until;
}
// 관리자 화면: 하루에 한 번
export const adminShouldShow = (st, today = todayKo()) => st.day !== today;

// ───────── 이 기기(브라우저)에만 저장하는 값 ─────────
const KEY_C = 'p442.install.c';
const KEY_A = 'p442.install.a';
const read = (k, d) => { try { return { ...d, ...(JSON.parse(localStorage.getItem(k)) || {}) }; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 불가(사생활 보호 모드 등)면 무시 */ } };
export const loadCustomer = () => read(KEY_C, { visits: 0, closes: 0, until: 0 });
export const saveCustomer = (v) => write(KEY_C, v);
export const loadAdmin = () => read(KEY_A, { day: '' });
export const saveAdmin = (v) => write(KEY_A, v);
// 브라우저를 연 뒤 처음 한 번만 방문 횟수를 올립니다(같은 방문에서 페이지를 옮겨도 1회).
export function countVisit() {
  const st = loadCustomer();
  try {
    if (!sessionStorage.getItem('p442.sess')) { sessionStorage.setItem('p442.sess', '1'); st.visits += 1; saveCustomer(st); }
  } catch { /* 무시 */ }
  return st;
}

// ───────── 안드로이드 [설치] 버튼 ─────────
// 브라우저가 "설치 가능" 신호(beforeinstallprompt)를 한 번만 보내므로, 가장 먼저 불러지는 이 파일에서 받아 둡니다.
let deferred = null;
const listeners = new Set();
const ping = () => listeners.forEach((f) => f());
// 처음 열린 주소: 관리자 앱과 고객 앱은 설정 파일이 달라서, 설치 신호가 어느 쪽 것인지 구분하는 데 씁니다.
export const initialPath = typeof window !== 'undefined' ? window.location.pathname : '';
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; ping(); });
  window.addEventListener('appinstalled', () => { deferred = null; ping(); });
}
export async function promptInstall() {
  if (!deferred) return 'none';
  const ev = deferred; deferred = null; ping();
  try { ev.prompt(); const r = await ev.userChoice; return r.outcome; } catch { return 'error'; }
}

// 컴포넌트에서 쓰는 훅: 기기 정보(마운트 후)와 설치 버튼 사용 가능 여부
export function useInstall() {
  const [env, setEnv] = useState(null);
  const [can, setCan] = useState(false);
  useEffect(() => {
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
    setEnv(detectEnv({ ua: navigator.userAgent, platform: navigator.platform, touch: navigator.maxTouchPoints, standalone }));
    const f = () => setCan(Boolean(deferred));
    listeners.add(f); f();
    return () => { listeners.delete(f); };
  }, []);
  return { env, canPrompt: can };
}

// 카카오톡 안에서 열었을 때 기본 브라우저로 다시 여는 주소(카카오톡 전용)
export const kakaoExternalUrl = (href) => `kakaotalk://web/openExternal?url=${encodeURIComponent(href)}`;
