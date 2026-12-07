'use client';
import { createClient } from '@supabase/supabase-js';

// 브라우저에서 쓰는 Supabase 연결(관리자 화면 전용). 공개용 키만 사용합니다.
let client = null;
export function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  if (!client) client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}
