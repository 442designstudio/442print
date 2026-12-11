import { createClient } from '@supabase/supabase-js';
import { env } from './runtimeEnv.js';

// 서버 함수(functions/api) 전용 Supabase 연결. SUPABASE_SERVICE_ROLE_KEY 는 비밀 키라서
// Cloudflare Pages 의 암호화 환경 변수 / .dev.vars 에만 넣고, 화면 코드·채팅·ZIP 에는 절대 넣지 않습니다.
export function getServiceClient() {
  const url = (env().SUPABASE_URL || env().NEXT_PUBLIC_SUPABASE_URL);
  const key = env().SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
