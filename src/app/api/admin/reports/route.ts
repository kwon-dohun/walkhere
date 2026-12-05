import { type NextRequest, type NextResponse } from 'next/server';
import { jsonNoStore, requireAdmin } from '@/lib/admin-auth';
import { REPORT_TO_SITE_STATUS, type AdminReport } from '@/lib/admin-types';
import { SiteStatusSchema, ReportTypeSchema } from '@/lib/schema';
import { getSupabaseAdminClient } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const LIMIT = 200;

type Embedded<T> = T | T[] | null;

interface RawReport {
  id: string;
  spot_id: string;
  report_type: string;
  message: string | null;
  status: string;
  resolved: boolean;
  created_at: string;
  spots: Embedded<{
    name_ko: string;
    site_status: string | null;
    last_verified_at: string | null;
    walks: Embedded<{ slug: string; title_ko: string }>;
  }>;
}

/** PostgREST 의 to-one 임베드는 객체 또는 길이 1짜리 배열로 올 수 있어 둘 다 받습니다. */
function first<T>(value: Embedded<T>): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

/** GET /api/admin/reports?show=pending|all  — 최신순 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const denied = requireAdmin(request);
  if (denied) return denied;

  const supabase = getSupabaseAdminClient();
  if (!supabase) return jsonNoStore({ error: 'not_configured' }, 503);

  const showAll = request.nextUrl.searchParams.get('show') === 'all';
  let query = supabase
    .from('spot_reports')
    .select(
      'id, spot_id, report_type, message, status, resolved, created_at, spots ( name_ko, site_status, last_verified_at, walks ( slug, title_ko ) )',
    )
    .order('created_at', { ascending: false })
    .limit(LIMIT);
  if (!showAll) query = query.eq('resolved', false);

  const { data, error } = await query;
  if (error) {
    console.error('[admin] reports query failed', error.message);
    return jsonNoStore({ error: 'query_failed' }, 500);
  }

  const reports: AdminReport[] = ((data ?? []) as unknown as RawReport[]).flatMap((row) => {
    const type = ReportTypeSchema.safeParse(row.report_type);
    if (!type.success) return [];
    const spot = first(row.spots);
    const walk = spot ? first(spot.walks) : null;
    const site = SiteStatusSchema.safeParse(spot?.site_status);
    return [
      {
        id: row.id,
        spotId: row.spot_id,
        reportType: type.data,
        message: row.message,
        status: row.status,
        resolved: row.resolved,
        createdAt: row.created_at,
        spotName: spot?.name_ko ?? null,
        walkSlug: walk?.slug ?? null,
        walkTitle: walk?.title_ko ?? null,
        currentSiteStatus: site.success ? site.data : null,
        lastVerifiedAt: spot?.last_verified_at ?? null,
        applicableStatus: REPORT_TO_SITE_STATUS[type.data] ?? null,
      },
    ];
  });

  return jsonNoStore({ reports });
}
