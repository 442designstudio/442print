'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { SITE } from '@/lib/site';
import { useCatalog } from '@/components/CatalogProvider';

const Ico = ({ children }) => <svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;
const tabs = [
  { href: '/', label: '홈', on: (p) => p === '/', icon: <path d="M3 11l9-8 9 8v10H3z" /> },
  { href: '/#products', label: '품목', on: (p) => p.startsWith('/p/'), icon: <><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></> },
  { href: '/custom', label: '맞춤주문', on: (p) => p === '/custom', icon: <path d="M4 20l4-1 11-11-3-3L5 16z" /> },
  { href: '/design', label: '디자인', on: (p) => p === '/design', icon: <><circle cx="12" cy="12" r="9" /><circle cx="8.5" cy="10" r="1" /><circle cx="12" cy="7.5" r="1" /><circle cx="15.5" cy="10" r="1" /></> },
];

export default function SiteChrome() {
  const { products } = useCatalog();
  const path = usePathname() || '/';
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const k = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);

  return (
    <>
      <header className="top"><div>
        <Link href="/" className="logo" aria-label="442 PRINT 홈"><img src="/logo.png" alt="442" /><i>PRINT</i></Link>
        <nav className="nav"><Link href="/">PRODUCTS</Link><Link href="/custom">CUSTOM</Link><Link href="/design">DESIGN</Link><Link href="/order">ORDER</Link><a href="/admin/">ADMIN</a></nav>
        <button className="burger" type="button" aria-label="메뉴 열기" aria-expanded={open} onClick={() => setOpen(true)}><i /><i /><i /></button>
      </div></header>

      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={open ? 'drawer open' : 'drawer'} aria-hidden={!open} aria-label="전체 메뉴">
        <button className="x" type="button" aria-label="메뉴 닫기" onClick={() => setOpen(false)}>✕</button>
        <h4>PRODUCTS</h4>
        {products.map((p) => <a key={p.slug} href={`/p/${p.slug}/`}>{p.name}</a>)}
        <h4>SERVICE</h4>
        <Link href="/custom">맞춤형 인쇄 주문</Link>
        <Link href="/design">디자인 의뢰 · 비용 안내</Link>
        <Link href="/order">주문 조회 · 파일 올리기</Link>
        <h4>ADMIN</h4>
        <a href="/admin/">관리자 (로그인)</a>
        <h4>INFO</h4>
        <Link href="/terms/">이용약관</Link>
        <Link href="/refund/">환불·취소 규정</Link>
        <Link href="/privacy/">개인정보처리방침</Link>
        <Link href="/install/">홈 화면에 추가하는 법</Link>
        <a href="https://442ds.com" target="_blank" rel="noopener noreferrer">442 Design Studio 소개</a>
        <a href={`tel:${SITE.phone.replace(/-/g, '')}`}>전화 문의 {SITE.phone}</a>
        <a href={`tel:${SITE.phone2.replace(/-/g, '')}`}>전화 문의 {SITE.phone2}</a>
        <a href={`sms:${SITE.phone.replace(/-/g, '')}`}>문자 문의 {SITE.phone}</a>
        <a href={`sms:${SITE.phone2.replace(/-/g, '')}`}>문자 문의 {SITE.phone2}</a>
        <a href={`mailto:${SITE.email}`}>이메일 {SITE.email}</a>
        <a href={`https://www.instagram.com/${SITE.insta}/`} target="_blank" rel="noopener noreferrer">인스타그램 @{SITE.insta}</a>
      </aside>

      <nav className="bottom" aria-label="하단 메뉴">
        {tabs.map((t) => (
          <Link key={t.label} href={t.href} className={t.on(path) ? 'on' : ''}><Ico>{t.icon}</Ico>{t.label}</Link>
        ))}
        <button type="button" onClick={() => setOpen(true)}><Ico><path d="M4 7h16M4 12h16M4 17h16" /></Ico>메뉴</button>
      </nav>
    </>
  );
}
