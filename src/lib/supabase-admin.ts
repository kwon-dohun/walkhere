/**
 * 어드민 전용 Supabase 클라이언트 (서버 전용).
 *
 * SUPABASE_SERVICE_ROLE_KEY 는 RLS 를 우회하는 비밀 키입니다.
 *  - 절대 NEXT_PUBLIC_ 접두사를 붙이지 말고, 'use client' 파일에서 import 하지 마세요.
 *  - 이 파일은 /admin 서버 컴포넌트와 /api/admin/* 라우트에서만 import 합니다.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getAdminConfigStatus, readServiceRoleKey, readSupabaseUrl } from './admin-config';

let cached: SupabaseClient | null = null;

export function getSupabaseAdminClient(): SupabaseClient | null {
  const status = getAdminConfigStatus();
  if (!status.supabaseUrl || !status.serviceRoleKey) return null;
  if (!cached) {
    cached = createClient(readSupabaseUrl(), readServiceRoleKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cached;
}
