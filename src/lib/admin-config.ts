/**
 * 어드민 환경변수 점검 (서버 전용, 값은 절대 돌려주지 않고 "설정 여부"만 알려줍니다).
 * admin-auth.ts 와 supabase-admin.ts 가 함께 쓰며, 서로를 import 하지 않도록 따로 분리했습니다.
 */

export const MIN_ADMIN_PASSWORD_LENGTH = 12;

export function readAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() ?? '';
}

export function readSupabaseUrl(): string {
  return (process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? '').trim();
}

export function readServiceRoleKey(): string {
  return process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';
}

export interface AdminConfigStatus {
  /** ADMIN_PASSWORD 가 12자 이상으로 설정됨 */
  adminPassword: boolean;
  supabaseUrl: boolean;
  serviceRoleKey: boolean;
  /** 세 가지가 모두 설정되어 어드민을 쓸 수 있는 상태 */
  ready: boolean;
}

export function getAdminConfigStatus(): AdminConfigStatus {
  const adminPassword = readAdminPassword().length >= MIN_ADMIN_PASSWORD_LENGTH;
  const supabaseUrl = readSupabaseUrl().length > 0;
  const serviceRoleKey = readServiceRoleKey().length > 0;
  return { adminPassword, supabaseUrl, serviceRoleKey, ready: adminPassword && supabaseUrl && serviceRoleKey };
}
