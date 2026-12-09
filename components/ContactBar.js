'use client';
import { useEffect, useState } from 'react';
import { won } from '@/lib/products';
import { telHref, smsHref } from '@/lib/contact';
import { SITE } from '@/lib/site';

// 폰(폭 640px 미만) 하단 고정 바: 합계 · 전화 · 문자 · 견적. 하단 메뉴 바로 위에 붙습니다.
export default function ContactBar({ total, body }) {
  const [ua, setUa] = useState('');
  useEffect(() => setUa(navigator.userAgent || ''), []);
  return (
    <>
      <div className="cbar-gap" aria-hidden="true" />
      <div className="cbar" role="group" aria-label="문의 바로가기">
        <div className="cbar-sum"><small>합계</small><b>{won(total)}</b></div>
        <a href={telHref(SITE.phone)}>전화</a>
        <a href={smsHref(SITE.phone, body, ua)}>문자</a>
        <a className="on" href="#qreq">견적</a>
      </div>
    </>
  );
}
