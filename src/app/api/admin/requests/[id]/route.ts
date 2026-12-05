import { type NextRequest, type NextResponse } from 'next/server';
import { jsonNoStore, requireAdmin } from '@/lib/admin-auth';
import { IdSchema, RequestUpdateSchema } from '@/lib/admin-types';
import { getSupabaseAdminClient } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** PATCH /api/admin/requests/:id  { status?: 'NEW'|'REVIEWED'|'DONE', admin_note?: string|null } */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const denied = requireAdmin(request);
  if (denied) return denied;

  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return jsonNoStore({ error: 'bad_id' }, 400);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: 'bad_request' }, 400);
  }
  const parsed = RequestUpdateSchema.safeParse(body);
  if (!parsed.success) return jsonNoStore({ error: 'bad_request' }, 400);

  const supabase = getSupabaseAdminClient();
  if (!supabase) return jsonNoStore({ error: 'not_configured' }, 503);

  const update: { status?: string; admin_note?: string | null } = {};
  if (parsed.data.status !== undefined) update.status = parsed.data.status;
  if (parsed.data.admin_note !== undefined) {
    const note = parsed.data.admin_note === null ? null : parsed.data.admin_note.trim();
    update.admin_note = note === '' ? null : note;
  }

  const { data, error } = await supabase
    .from('walk_requests')
    .update(update)
    .eq('id', id)
    .select('id, status, admin_note')
    .maybeSingle();
  if (error) {
    console.error('[admin] request update failed', error.message);
    return jsonNoStore({ error: 'update_failed' }, 500);
  }
  if (!data) return jsonNoStore({ error: 'not_found' }, 404);

  return jsonNoStore({ ok: true, status: data.status, adminNote: data.admin_note });
}
