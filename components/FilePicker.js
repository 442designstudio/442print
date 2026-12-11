'use client';
import { useState } from 'react';
import { ACCEPT, MAX_FILES, checkFiles, fmtBytes } from '@/lib/orderFilesShared';

// 파일 여러 개 고르기. 고르는 즉시 형식·크기·개수를 점검하고, 접수(또는 [올리기])를 눌렀을 때 실제로 올라갑니다.
export default function FilePicker({ files, setFiles, existingCount = 0, disabled = false, label = '파일 선택' }) {
  const [err, setErr] = useState('');
  function pick(e) {
    const add = [...(e.target.files || [])];
    e.target.value = ''; // 같은 파일을 다시 고를 수 있게
    if (!add.length) return;
    const next = [...files, ...add.filter((f) => !files.some((x) => x.name === f.name && x.size === f.size))];
    const msg = checkFiles(next.map((f) => ({ name: f.name, size: f.size })), { count: existingCount, bytes: 0 });
    if (msg) { setErr(msg); return; }
    setErr(''); setFiles(next);
  }
  return (
    <div>
      <label htmlFor="fp-input">{label}</label>
      <input id="fp-input" type="file" multiple accept={ACCEPT} onChange={pick} disabled={disabled} />
      <p className="note" style={{ margin: '6px 0 0' }}>PDF·AI·EPS·PSD·JPG·PNG·ZIP 등, 파일 하나 50MB 이하, 최대 {MAX_FILES}개. 가능하면 PDF나 AI 파일을 권장합니다. 접수 후 90일간 보관합니다.</p>
      {err && <div className="box err" role="alert" style={{ margin: '8px 0 0' }}>{err}</div>}
      {files.length > 0 && (
        <ul className="fp-list">
          {files.map((f, i) => (
            <li key={f.name + f.size}>
              <span>{f.name} <small>({fmtBytes(f.size)})</small></span>
              {!disabled && <button type="button" className="adm-mini del" onClick={() => setFiles(files.filter((_, j) => j !== i))}>빼기</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
