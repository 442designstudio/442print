'use client';
import Link from 'next/link';
import AdminGate from '@/components/admin/AdminGate';
import { ADMIN_MENU } from '@/lib/adminMenu';

export default function AdminHome() {
  return (
    <AdminGate>
      {() => (
        <div>
          <h1>관리자</h1>
          <p className="sub">상품·가격을 준비하고, 손님의 견적 요청을 확인해 견적서를 만들고, 계약금 결제를 받습니다.</p>
          <div className="choice">
            {ADMIN_MENU.map((m) => (
              <Link key={m.href} href={m.href} className="adm-card"><b>{m.label}</b><span>{m.desc}</span></Link>
            ))}
          </div>
        </div>
      )}
    </AdminGate>
  );
}
