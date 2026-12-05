import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_COOKIE, isSameOrigin, jsonNoStore, sessionCookieOptions } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** POST /api/admin/logout -> 세션 쿠키 삭제 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!isSameOrigin(request)) return jsonNoStore({ error: 'bad_origin' }, 403);
  const response = jsonNoStore({ ok: true });
  response.cookies.set(ADMIN_COOKIE, '', sessionCookieOptions(0));
  return response;
}
