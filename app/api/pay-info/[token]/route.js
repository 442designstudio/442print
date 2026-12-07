import { NextResponse } from 'next/server';
import { getServiceClient, UUID_RE } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';
const H = { 'Cache-Control': 'no-store' };
const fail = (status, message) => NextResponse.json({ ok: false, message }, { status, headers: H });

// 손님 결제 화면에 보여 줄 정보만 돌려줍니다(결제 키·내부 번호 등은 제외).
export async function GET(_req, { params }) {
  const token = params?.token;
  if (!UUID_RE.test(token || '')) return fail(404, '결제 링크가 올바르지 않습니다.');
  const sb = getServiceClient();
  if (!sb) return fail(503, '결제 서버 설정이 아직 되어 있지 않습니다. 관리자에게 문의해 주세요.');

  const { data: p, error } = await sb.from('quote_payments').select('*').eq('token', token).maybeSingle();
  if (error || !p) return fail(404, '결제 링크를 찾을 수 없습니다.');
  const { data: q } = await sb.from('quotes').select('customer, meta, items').eq('id', p.quote_id).maybeSingle();

  const items = Array.isArray(q?.items) ? q.items.slice(0, 20).map((r) => ({ name: String(r.name || ''), spec: String(r.spec || ''), qty: Number(r.qty) || 0 })) : [];
  return NextResponse.json({
    ok: true,
    payment: {
      status: p.status,
      orderId: p.order_id,
      orderName: p.order_name,
      amount: Number(p.amount),
      total: Number(p.quote_total),
      balance: Number(p.quote_total) - Number(p.amount),
      rate: Number(p.rate),
      customerName: p.customer_name,
      customerEmail: p.customer_email,
      method: p.method,
      approvedAt: p.approved_at,
      receiptUrl: p.receipt_url,
      seller: q?.meta?.me || '',
      items,
    },
  }, { headers: H });
}
