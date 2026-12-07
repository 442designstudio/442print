'use client';
import { getSupabase } from '@/lib/supabase';
import { LEGAL } from '@/lib/legal';

// 견적 요청 접수(손님 화면 → DB). 읽기 권한은 손님에게 없으므로 저장 결과만 돌려받습니다.
export async function submitRequest(row) {
  const sb = getSupabase();
  if (!sb) return { ok: false, error: '접수 기능이 아직 연결되지 않았습니다.' };
  const { error } = await sb.from('quote_requests').insert(row);
  if (error) return { ok: false, error: '접수하지 못했습니다. 잠시 후 다시 시도해 주세요. (' + error.message + ')' };
  // 접수가 저장되면 관리자에게 알림을 보내 달라고 서버에 알립니다. 실패해도 손님 화면에는 영향이 없습니다(나중에 관리자 화면에서 다시 확인 가능).
  try {
    fetch('/api/notify/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'requests' }), keepalive: true }).catch(() => {});
  } catch { /* 무시 */ }
  return { ok: true };
}

// 계약금(기본 30%)을 10원 단위로 반올림해 계산합니다. 합계는 부가세 포함 금액을 넣습니다.
export const DEPOSIT_RATE = 30;
export function depositOf(total, rate = DEPOSIT_RATE) {
  const dep = Math.round((Number(total) * rate) / 100 / 10) * 10;
  return { deposit: dep, balance: Number(total) - dep };
}

// 개인정보 수집·이용 동의 칸에 붙는 안내(전문은 /privacy/). 문구 기준은 lib/legal.js
export const PRIVACY_TEXT = `수집 항목: 이름·연락처·이메일(선택)·업체명(선택)·요청 내용. 목적: 견적 안내·상담·주문 접수. 보유: 거래가 없으면 접수일부터 ${LEGAL.quoteKeep}(요청하시면 먼저 삭제), 거래가 성립하면 법정 보관 기간. 동의하지 않으실 수 있으나 그러면 견적 요청을 할 수 없습니다. 접수 알림 이메일은 해외 서비스(Resend, 미국)로 발송됩니다.`;
