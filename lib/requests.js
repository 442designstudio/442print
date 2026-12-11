'use client';
import { LEGAL } from '@/lib/legal';
import { uploadOrderFiles } from '@/lib/orderFiles';

// 견적 요청 접수(손님 화면 → 서버 함수 /api/order-submit → DB). 봇 차단(Turnstile) 확인 후 서버가 저장하고 주문번호를 돌려줍니다.
export async function submitRequest(row, turnstileToken = '') {
  let j = null;
  try {
    const res = await fetch('/api/order-submit/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ row, turnstileToken }) });
    j = await res.json().catch(() => null);
  } catch {
    return { ok: false, error: '서버에 연결하지 못했습니다. 인터넷 연결을 확인하거나 전화·문자로 문의해 주세요.' };
  }
  if (!j?.ok) return { ok: false, error: j?.message || '접수하지 못했습니다. 잠시 후 다시 시도해 주세요.' };
  // 접수가 저장되면 관리자에게 알림을 보내 달라고 서버에 알립니다. 실패해도 손님 화면에는 영향이 없습니다(나중에 관리자 화면에서 다시 확인 가능).
  try {
    fetch('/api/notify/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'requests' }), keepalive: true }).catch(() => {});
  } catch { /* 무시 */ }
  return { ok: true, orderNo: j.orderNo };
}

// 접수 + 파일 올리기. 접수는 파일과 상관없이 먼저 저장되고, 파일이 실패해도 접수는 유지됩니다(주문 조회 화면에서 다시 올림).
export async function submitWithFiles(row, files, onProgress, turnstileToken = '') {
  const res = await submitRequest(row, turnstileToken);
  if (!res.ok) return res;
  if (!files || files.length === 0) return { ...res, upload: null };
  const upload = await uploadOrderFiles({ orderNo: res.orderNo, phone: row.phone, files, onProgress });
  return { ...res, upload };
}

// 계약금(기본 30%)을 10원 단위로 반올림해 계산합니다. 합계는 부가세 포함 금액을 넣습니다.
export const DEPOSIT_RATE = 30;
export function depositOf(total, rate = DEPOSIT_RATE) {
  const dep = Math.round((Number(total) * rate) / 100 / 10) * 10;
  return { deposit: dep, balance: Number(total) - dep };
}

// 개인정보 수집·이용 동의 칸에 붙는 안내(전문은 /privacy/). 문구 기준은 lib/legal.js
export const PRIVACY_TEXT = `수집 항목: 이름·연락처·이메일(선택)·업체명(선택)·요청 내용. 목적: 견적 안내·상담·주문 접수. 보유: 거래가 없으면 접수일부터 ${LEGAL.quoteKeep}(요청하시면 먼저 삭제), 거래가 성립하면 법정 보관 기간. 동의하지 않으실 수 있으나 그러면 견적 요청을 할 수 없습니다. 접수 알림 이메일은 해외 서비스(Resend, 미국)로 발송됩니다.`;
