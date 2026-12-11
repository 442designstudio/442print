'use client';
import { fmtOrderNo } from '@/lib/orderFilesShared';

// 접수 완료 화면의 주문번호·파일 결과 칸(상품 견적·맞춤 주문 공통)
export default function OrderDone({ result }) {
  const { orderNo, upload } = result;
  return (
    <div>
      <div className="adm-ok" role="status">견적 요청이 접수되었습니다. 담당자가 확인 후 입력하신 연락처로 견적서를 보내 드립니다. 감사합니다.</div>
      <div className="box">
        <div className="note" style={{ margin: 0 }}>주문번호</div>
        <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: '.06em', margin: '2px 0 6px' }}>{fmtOrderNo(orderNo)}</div>
        <div>주문번호와 접수 때 적으신 <b>연락처</b>로 <a href={`/order/?no=${orderNo}`} style={{ textDecoration: 'underline' }}>주문 조회</a> 화면에서 진행 상태를 보고 파일을 더 올릴 수 있습니다. 주문번호는 화면을 캡처하거나 적어 두세요.</div>
      </div>
      {upload && upload.done.length > 0 && <div className="adm-ok" role="status">파일 {upload.done.length}개를 올렸습니다: {upload.done.join(', ')}</div>}
      {upload && upload.failed.length > 0 && (
        <div className="box err" role="alert">
          다음 파일은 올리지 못했습니다: {upload.failed.join(', ')}<br />{upload.error && <>{upload.error}<br /></>}
          접수는 정상적으로 되었습니다. <a href={`/order/?no=${orderNo}`} style={{ textDecoration: 'underline' }}>주문 조회</a> 화면에서 다시 올려 주세요.
        </div>
      )}
    </div>
  );
}
