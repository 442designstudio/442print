'use client';
import { useEffect, useState } from 'react';
import PayClient from '@/components/PayClient';

// /pay/<토큰>/ (그리고 success, fail) 화면. 정적 사이트에서는 틀 화면 하나를 모든 결제 주소가 함께 쓰므로 주소창에서 토큰을 읽습니다.
export default function PayShell({ mode }) {
  const [token, setToken] = useState(null);
  useEffect(() => {
    const m = /^\/pay\/([^/]+)/.exec(window.location.pathname);
    setToken(m ? decodeURIComponent(m[1]) : '');
  }, []);
  if (token === null) return <p className="note" aria-busy="true">불러오는 중입니다…</p>;
  return <PayClient mode={mode} token={token} />;
}
