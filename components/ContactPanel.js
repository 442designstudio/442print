'use client';
import { useEffect, useState } from 'react';
import { telHref, smsHref, PHONES } from '@/lib/contact';

// 번호별 [전화] [문자] 버튼. body 가 있으면 문자 본문이 미리 채워집니다.
export default function ContactPanel({ body = '', title = '전화·문자로 바로 문의', lead = '' }) {
  const [ua, setUa] = useState('');
  useEffect(() => setUa(navigator.userAgent || ''), []);
  return (
    <section className="cpanel" id="contact" aria-label="전화·문자 문의">
      <h2>{title}</h2>
      {lead && <p className="note">{lead}</p>}
      {PHONES.map((p) => (
        <div className="cp-row" key={p}>
          <span>{p}</span>
          <a className="btn" href={telHref(p)}>전화</a>
          <a className="btn acc" href={smsHref(p, body, ua)}>문자</a>
        </div>
      ))}
      <p className="note">문자 버튼을 누르면 문자 앱이 열리고, 선택하신 사양이 본문에 미리 적혀 있습니다. 내용을 확인하고 보내기만 하세요.</p>
    </section>
  );
}
