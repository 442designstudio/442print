'use client';
import { useEffect, useState } from 'react';
import { lookupOrder, uploadOrderFiles } from '@/lib/orderFiles';
import { fmtOrderNo, fmtBytes, MAX_FILES } from '@/lib/orderFilesShared';
import FilePicker from '@/components/FilePicker';

const STATUS = { new: '접수됨 · 담당자 확인 중', working: '진행 중', quoted: '견적서를 보내 드렸습니다', closed: '종료' };
const dt = (d) => new Date(d).toLocaleString('ko-KR', { dateStyle: 'medium' });

export default function OrderLookup() {
  const [v, setV] = useState({ no: '', phone: '' });
  const [st, setSt] = useState({ busy: false, err: '', data: null });
  const [files, setFiles] = useState([]);
  const [up, setUp] = useState({ busy: false, step: '', msg: null });

  useEffect(() => { // 접수 완료 화면의 링크(?no=...)로 열면 주문번호를 채워 둡니다(연락처는 직접 입력)
    const no = new URLSearchParams(window.location.search).get('no');
    if (no) setV((x) => ({ ...x, no: fmtOrderNo(no.toUpperCase().replace(/[^A-Z0-9]/g, '')) }));
  }, []);

  async function find(e) {
    e?.preventDefault();
    setSt({ busy: true, err: '', data: null }); setUp({ busy: false, step: '', msg: null });
    const r = await lookupOrder(v.no, v.phone);
    setSt({ busy: false, err: r.ok ? '' : r.message, data: r.ok ? r : null });
  }

  async function upload() {
    setUp({ busy: true, step: '', msg: null });
    const r = await uploadOrderFiles({
      orderNo: v.no, phone: v.phone, files,
      onProgress: (p) => p.state === 'uploading' && setUp((u) => ({ ...u, step: `파일 올리는 중 (${p.index + 1}/${p.total}) ${p.name}` })),
    });
    setUp({ busy: false, step: '', msg: r.ok ? { type: 'ok', text: `파일 ${r.done.length}개를 올렸습니다.` } : { type: 'err', text: `${r.error || '올리지 못했습니다.'} ${r.failed.length ? '(' + r.failed.join(', ') + ')' : ''}` } });
    if (r.done.length) { setFiles([]); const again = await lookupOrder(v.no, v.phone); if (again.ok) setSt({ busy: false, err: '', data: again }); }
  }

  const d = st.data;
  return (
    <div>
      <form onSubmit={find}>
        <div className="row2">
          <div className="f"><label htmlFor="ol-no">주문번호</label><input id="ol-no" required maxLength={14} value={v.no} onChange={(e) => setV({ ...v, no: e.target.value })} placeholder="예: AB2CD-EF3GH" autoCapitalize="characters" autoComplete="off" /></div>
          <div className="f"><label htmlFor="ol-phone">연락처</label><input id="ol-phone" required type="tel" minLength={5} maxLength={30} value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} placeholder="접수 때 적은 번호" autoComplete="tel" /></div>
        </div>
        <button className="btn buy" type="submit" disabled={st.busy}>{st.busy ? '확인 중…' : '조회하기'}</button>
      </form>
      {st.err && <div className="box err" role="alert">{st.err}</div>}

      {d && (
        <div style={{ marginTop: 18 }}>
          <div className="box">
            <div className="note" style={{ margin: 0 }}>주문번호 {fmtOrderNo(d.order.orderNo)}</div>
            <div style={{ fontSize: 17, fontWeight: 600, margin: '4px 0' }}>{d.order.title}</div>
            <div>상태: <b>{STATUS[d.order.status] || d.order.status}</b></div>
            <div className="note" style={{ margin: '4px 0 0' }}>접수일 {dt(d.order.createdAt)} · 파일 보관 기한 {dt(d.order.expiresAt)}까지{d.order.expired ? ' (기한이 지났습니다)' : ''}</div>
          </div>

          <h2>올린 파일</h2>
          {d.files.length === 0 ? <p className="note">아직 올린 파일이 없습니다.</p> : (
            <ul className="fp-list">{d.files.map((f) => <li key={f.id}><span>{f.name} <small>({fmtBytes(f.size)})</small></span></li>)}</ul>
          )}

          {!d.order.expired && d.files.length < MAX_FILES && (
            <div className="box">
              <FilePicker files={files} setFiles={setFiles} existingCount={d.files.length} disabled={up.busy} label="파일 더 올리기" />
              {files.length > 0 && <button type="button" className="btn buy" style={{ marginTop: 10 }} disabled={up.busy} onClick={upload}>{up.busy ? (up.step || '올리는 중…') : `선택한 파일 ${files.length}개 올리기`}</button>}
              {up.msg && <div className={up.msg.type === 'ok' ? 'adm-ok' : 'box err'} role="status" style={{ marginTop: 10 }}>{up.msg.text}</div>}
            </div>
          )}
          <p className="note">올리신 파일은 담당자만 볼 수 있습니다. 파일 교체·삭제나 다른 문의는 전화·문자로 연락해 주세요.</p>
        </div>
      )}
    </div>
  );
}
