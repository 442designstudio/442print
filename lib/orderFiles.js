'use client';
import { getSupabase } from '@/lib/supabase';
import { BUCKET, checkFiles } from '@/lib/orderFilesShared';

// 서버(/api/order)에 요청 보내기. 서버가 JSON 이 아닌 답을 줘도(점검 중 등) 화면이 깨지지 않게 처리합니다.
async function call(body) {
  try {
    const res = await fetch('/api/order/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => null);
    if (!j) return { ok: false, message: '서버 응답을 읽지 못했습니다. 잠시 후 다시 시도해 주세요.' };
    return j;
  } catch {
    return { ok: false, message: '서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.' };
  }
}
export const lookupOrder = (orderNo, phone) => call({ action: 'lookup', orderNo, phone });

// 파일 올리기: ① 서버에서 1회용 업로드 주소 받기 → ② 파일을 한 개씩 저장 공간으로 직접 올리기 → ③ 서버가 올라갔는지 확인
// onProgress({ index, total, name, state: 'uploading' | 'done' | 'fail' })
export async function uploadOrderFiles({ orderNo, phone, files, onProgress }) {
  const err = checkFiles(files.map((f) => ({ name: f.name, size: f.size })));
  if (err) return { ok: false, error: err, done: [], failed: files.map((f) => f.name) };
  const sb = getSupabase();
  if (!sb) return { ok: false, error: '파일 올리기가 아직 연결되지 않았습니다.', done: [], failed: files.map((f) => f.name) };
  const signed = await call({ action: 'sign', orderNo, phone, files: files.map((f) => ({ name: f.name, size: f.size })) });
  if (!signed.ok) return { ok: false, error: signed.message, done: [], failed: files.map((f) => f.name) };

  const sent = [];
  for (let i = 0; i < files.length; i++) {
    const u = signed.uploads[i];
    onProgress?.({ index: i, total: files.length, name: files[i].name, state: 'uploading' });
    const { error } = await sb.storage.from(BUCKET).uploadToSignedUrl(u.path, u.token, files[i]);
    if (error) onProgress?.({ index: i, total: files.length, name: files[i].name, state: 'fail' });
    else sent.push(i);
  }
  let okIdx = [];
  if (sent.length) {
    const done = await call({ action: 'complete', orderNo, phone, ids: sent.map((i) => signed.uploads[i].id) });
    const okIds = new Set((done.results || []).filter((r) => r.ok).map((r) => r.id));
    okIdx = sent.filter((i) => okIds.has(signed.uploads[i].id));
  }
  okIdx.forEach((i) => onProgress?.({ index: i, total: files.length, name: files[i].name, state: 'done' }));
  const done = okIdx.map((i) => files[i].name);
  const failed = files.filter((_, i) => !okIdx.includes(i)).map((f) => f.name);
  return { ok: failed.length === 0, done, failed, error: failed.length ? '일부 파일을 올리지 못했습니다.' : '' };
}
