import { type NextRequest, type NextResponse } from 'next/server';
import { jsonNoStore, requireAdmin } from '@/lib/admin-auth';
import { REQUEST_STATUSES, type AdminRequest, type RequestStatus } from '@/lib/admin-types';
import { getSupabaseAdminClient } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const LIMIT = 300;

interface RawRequest {
  id: string;
  work_title: string;
  region: string | null;
  note: string | null;
  lang: string;
  status: string;
  admin_note: string | null;
  created_at: string;
}

function toStatus(value: string): RequestStatus {
  return (REQUEST_STATUSES as readonly string[]).includes(value) ? (value as RequestStatus) : 'NEW';
}

/** GET /api/admin/requests?status=NEW|REVIEWED|DONE (생략하면 전체) — 최신순 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const denied = requireAdmin(request);
  if (denied) return denied;

  const supabase = getSupabaseAdminClient();
  if (!supabase) return jsonNoStore({ error: 'not_configured' }, 503);

  const statusParam = request.nextUrl.searchParams.get('status');
  let query = supabase
    .from('walk_requests')
    .select('id, work_title, region, note, lang, status, admin_note, created_at')
    .order('created_at', { ascending: false })
    .limit(LIMIT);
  if (statusParam && (REQUEST_STATUSES as readonly string[]).includes(statusParam)) {
    query = query.eq('status', statusParam);
  }

  const { data, error } = await query;
  if (error) {
    console.error('[admin] requests query failed', error.message);
    return jsonNoStore({ error: 'query_failed' }, 500);
  }

  const requests: AdminRequest[] = ((data ?? []) as unknown as RawRequest[]).map((row) => ({
    id: row.id,
    workTitle: row.work_title,
    region: row.region,
    note: row.note,
    lang: row.lang,
    status: toStatus(row.status),
    adminNote: row.admin_note,
    createdAt: row.created_at,
  }));

  return jsonNoStore({ requests });
}
