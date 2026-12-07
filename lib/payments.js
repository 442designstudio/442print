'use client';
// 계약금 결제 링크 공통 도우미(관리자 화면용)
export const PAY_STATUS = { ready: '결제 대기', paid: '결제 완료', failed: '결제 실패', canceled: '취소됨' };
export const payUrl = (token) => `${window.location.origin}/pay/${token}/`;
export const dtKo = (d) => new Date(d).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' });

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* 아래 대체 방법 */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch { return false; }
}
