// 주문번호·첨부 파일 규칙(화면과 서버 함수가 같은 규칙을 씁니다). 브라우저·서버 어디서나 쓸 수 있게 외부 부품 없이 만듭니다.
export const BUCKET = 'order-files';
export const MAX_FILE_BYTES = 50 * 1024 * 1024; // 파일 하나(Supabase 무료 한도)
export const MAX_FILES = 10; // 주문 하나당 개수
export const MAX_TOTAL_BYTES = 200 * 1024 * 1024; // 주문 하나당 합계(무료 저장 공간 1GB 보호)
export const KEEP_DAYS = 90; // 접수일부터 보관 일수
export const ALLOWED_EXT = ['pdf', 'ai', 'eps', 'psd', 'indd', 'jpg', 'jpeg', 'png', 'tif', 'tiff', 'svg', 'zip', 'hwp', 'hwpx', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx'];

// 주문번호: I·O(0·1 과 헷갈림)를 뺀 32글자 10자리. DB 규칙 ^[A-HJ-NP-Z2-9]{10}$ 와 같음
export const ORDER_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ORDER_NO_RE = /^[A-HJ-NP-Z2-9]{10}$/;
export function newOrderNo() {
  const b = new Uint8Array(10);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => ORDER_ALPHABET[x & 31]).join(''); // 256 이 32 로 나누어떨어져 치우침 없음
}
export const normOrderNo = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const fmtOrderNo = (n) => (n && n.length === 10 ? `${n.slice(0, 5)}-${n.slice(5)}` : n || '');

export const digits = (p) => String(p || '').replace(/\D/g, '');
export const phoneMatches = (a, b) => { const x = digits(a), y = digits(b); return x.length >= 5 && x === y; };

export const extOf = (name) => { const m = /\.([A-Za-z0-9]{1,10})$/.exec(String(name || '')); return m ? m[1].toLowerCase() : ''; };
export const cleanName = (name) => String(name || '').replace(/[\u0000-\u001f\u007f/\\]/g, '_').trim().slice(0, 200);
export const fmtBytes = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1024))}KB`);
export const ACCEPT = ALLOWED_EXT.map((e) => '.' + e).join(',');

// 올리려는 파일 목록 점검 → 오류 글(없으면 ''). existing: 이미 올라간 개수·용량
export function checkFiles(list, existing = { count: 0, bytes: 0 }) {
  if (!Array.isArray(list) || list.length === 0) return '올릴 파일을 선택해 주세요.';
  if (existing.count + list.length > MAX_FILES) return `파일은 주문 하나에 ${MAX_FILES}개까지 올릴 수 있습니다.`;
  let total = existing.bytes;
  for (const f of list) {
    const name = cleanName(f?.name), size = Number(f?.size);
    if (!name || !Number.isFinite(size) || size <= 0) return '파일 정보가 올바르지 않습니다.';
    if (!ALLOWED_EXT.includes(extOf(name))) return `"${name}" 은(는) 올릴 수 없는 형식입니다. (${ALLOWED_EXT.join(', ')})`;
    if (size > MAX_FILE_BYTES) return `"${name}" 이(가) 50MB 를 넘습니다. 파일을 줄이거나 나누어 올려 주세요.`;
    total += size;
  }
  if (total > MAX_TOTAL_BYTES) return `주문 하나에 올릴 수 있는 파일 합계는 ${Math.round(MAX_TOTAL_BYTES / 1024 / 1024)}MB 입니다.`;
  return '';
}
