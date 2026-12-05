import { type NextRequest, type NextResponse } from 'next/server';
import { jsonNoStore, requireAdmin } from '@/lib/admin-auth';
import { IdSchema, REPORT_TO_SITE_STATUS, ReportActionSchema } from '@/lib/admin-types';
import { getKstDateString } from '@/lib/closed-days';
import { ReportTypeSchema } from '@/lib/schema';
import { getSupabaseAdminClient } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/admin/reports/:id  { action: 'apply' | 'review' | 'dismiss' }
 *  - apply  : 제보 유형에 맞게 spots.site_status 를 바꾸고 last_verified_at 을 오늘(KST)로 갱신한 뒤,
 *             제보를 status='applied', resolved=true 로 표시합니다.
 *  - review : 스팟은 건드리지 않고 제보만 status='reviewed', resolved=true 로 표시합니다.
 *  - dismiss: 기각. status='dismissed', resolved=true.
 */
export async function POST(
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
  const parsed = ReportActionSchema.safeParse(body);
  if (!parsed.success) return jsonNoStore({ error: 'bad_request' }, 400);
  const { action } = parsed.data;

  const supabase = getSupabaseAdminClient();
  if (!supabase) return jsonNoStore({ error: 'not_configured' }, 503);

  const { data: report, error: readError } = await supabase
    .from('spot_reports')
    .select('id, spot_id, report_type, resolved')
    .eq('id', id)
    .maybeSingle();
  if (readError) {
    console.error('[admin] report read failed', readError.message);
    return jsonNoStore({ error: 'query_failed' }, 500);
  }
  if (!report) return jsonNoStore({ error: 'not_found' }, 404);
  if (report.resolved) return jsonNoStore({ error: 'already_resolved' }, 409);

  if (action === 'apply') {
    const type = ReportTypeSchema.safeParse(report.report_type);
    const siteStatus = type.success ? REPORT_TO_SITE_STATUS[type.data] : undefined;
    if (!siteStatus) return jsonNoStore({ error: 'not_applicable' }, 422);

    const { data: updatedSpot, error: spotError } = await supabase
      .from('spots')
      .update({ site_status: siteStatus, last_verified_at: getKstDateString() })
      .eq('id', report.spot_id)
      .select('id')
      .maybeSingle();
    if (spotError) {
      console.error('[admin] spot update failed', spotError.message);
      return jsonNoStore({ error: 'spot_update_failed' }, 500);
    }
    if (!updatedSpot) return jsonNoStore({ error: 'spot_not_found' }, 404);
  }

  const nextStatus = action === 'apply' ? 'applied' : action === 'review' ? 'reviewed' : 'dismissed';
  const { error: reportError } = await supabase
    .from('spot_reports')
    .update({ status: nextStatus, resolved: true })
    .eq('id', id);
  if (reportError) {
    console.error('[admin] report update failed', reportError.message);
    return jsonNoStore({ error: 'report_update_failed' }, 500);
  }

  return jsonNoStore({ ok: true, status: nextStatus });
}
