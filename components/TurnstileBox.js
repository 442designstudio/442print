'use client';
import { useEffect, useRef } from 'react';

// Cloudflare Turnstile(무료 봇 확인) 칸. 빌드 환경 변수 NEXT_PUBLIC_TURNSTILE_SITE_KEY 가 없으면 아무것도 그리지 않습니다(봇 차단 꺼짐).
// 확인이 끝나면 onToken(토큰), 만료·오류면 onToken('') 을 부릅니다. resetKey 가 바뀔 때마다 새 확인을 받습니다(토큰은 1회용).
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading = null;
const load = () => {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SRC; s.async = true; s.defer = true;
      s.onload = () => resolve(window.turnstile);
      s.onerror = () => { loading = null; reject(new Error('turnstile load failed')); };
      document.head.appendChild(s);
    });
  }
  return loading;
};

export default function TurnstileBox({ onToken, resetKey = 0 }) {
  const box = useRef(null);
  const wid = useRef(null);
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return undefined;
    let dead = false;
    onToken('');
    load().then((ts) => {
      if (dead || !box.current) return;
      if (wid.current !== null) { try { ts.remove(wid.current); } catch { /* 무시 */ } }
      wid.current = ts.render(box.current, {
        sitekey: TURNSTILE_SITE_KEY, theme: 'dark', language: 'ko',
        callback: (t) => onToken(t), 'expired-callback': () => onToken(''), 'error-callback': () => onToken(''),
      });
    }).catch(() => onToken(''));
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);
  if (!TURNSTILE_SITE_KEY) return null;
  return <div style={{ margin: '12px 0' }}><div ref={box} /><p className="note" style={{ margin: '4px 0 0' }}>봇 방지 확인이 끝나면 접수 버튼이 켜집니다.</p></div>;
}
