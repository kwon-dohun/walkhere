import { NextResponse, type NextRequest } from 'next/server';
import {
  ADMIN_COOKIE,
  clearLoginFailures,
  clientKey,
  createSessionToken,
  isLoginBlocked,
  isSameOrigin,
  jsonNoStore,
  recordLoginFailure,
  sessionCookieOptions,
  verifyPassword,
} from '@/lib/admin-auth';
import { getAdminConfigStatus } from '@/lib/admin-config';
import { LoginSchema } from '@/lib/admin-types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const FAILURE_DELAY_MS = 600;

/** POST /api/admin/login  { password } -> HTTP-only 세션 쿠키 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!getAdminConfigStatus().ready) return jsonNoStore({ error: 'not_configured' }, 503);
  if (!isSameOrigin(request)) return jsonNoStore({ error: 'bad_origin' }, 403);

  const key = clientKey(request);
  if (isLoginBlocked(key)) return jsonNoStore({ error: 'too_many_attempts' }, 429);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: 'bad_request' }, 400);
  }
  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) return jsonNoStore({ error: 'bad_request' }, 400);

  if (!verifyPassword(parsed.data.password)) {
    recordLoginFailure(key);
    // 무차별 대입을 늦추기 위한 고정 지연
    await new Promise((resolve) => setTimeout(resolve, FAILURE_DELAY_MS));
    return jsonNoStore({ error: 'invalid_password' }, 401);
  }

  clearLoginFailures(key);
  const response = jsonNoStore({ ok: true });
  response.cookies.set(ADMIN_COOKIE, createSessionToken(), sessionCookieOptions());
  return response;
}
