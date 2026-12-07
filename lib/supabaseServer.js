import { createClient } from '@supabase/supabase-js';

// 서버(API 라우트) 전용 Supabase 연결. SUPABASE_SERVICE_ROLE_KEY 는 비밀 키라서
// .env.local / Vercel 환경 변수에만 넣고, 화면 코드·채팅·ZIP 에는 절대 넣지 않습니다.
export function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
