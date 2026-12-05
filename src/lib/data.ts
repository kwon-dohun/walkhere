import { cache } from 'react';
import { z } from 'zod';
import rawLocalData from '../../data/initial-walks.json';
import {
  LocalDataSchema,
  WalkRowSchema,
  WorkSchema,
  type LocalData,
  type WalkWithRelations,
  type Work,
  type WalkRow,
} from './schema';
import { getSupabaseClient } from './supabase';

export type DataSource = 'supabase' | 'local';

export interface WalksResult {
  walks: WalkWithRelations[];
  source: DataSource;
}

/** Supabase 에서 코스를 한 번에 가져올 개수 (PostgREST 기본 최대 행 수 1000 을 넘지 않도록 나눠서 읽습니다) */
const SUPABASE_PAGE_SIZE = 200;

/** 스팟을 order_index 순으로 정렬하고 work 를 붙입니다. 연결되는 work 가 없는 walk 는 제외. */
function attachRelations(walks: WalkRow[], works: Work[]): WalkWithRelations[] {
  const workMap = new Map(works.map((w) => [w.id, w]));
  const result: WalkWithRelations[] = [];
  for (const walk of walks) {
    const work = workMap.get(walk.work_id);
    if (!work) {
      console.warn(`[WalkHere] walk "${walk.slug}" 의 work_id(${walk.work_id}) 에 해당하는 작품이 없어 건너뜁니다.`);
      continue;
    }
    result.push({
      ...walk,
      work,
      spots: [...walk.spots].sort((a, b) => a.order_index - b.order_index),
    });
  }
  return result;
}

/**
 * 로컬 JSON 파싱 결과. 코스가 수백 개로 늘어나면 JSON 검증 비용이 커지므로
 * 서버 프로세스 안에서 한 번만 파싱하고 재사용합니다. (JSON 은 빌드/배포 시점에 고정됩니다)
 */
let localDataCache: LocalData | null = null;

function parseLocalData(): LocalData {
  if (localDataCache === null) {
    localDataCache = LocalDataSchema.parse(rawLocalData);
  }
  return localDataCache;
}

/** 로컬 JSON. includeDrafts=false 이면 is_published=true 인 코스만 반환합니다. */
function loadLocal(includeDrafts: boolean): WalkWithRelations[] {
  const parsed = parseLocalData();
  return attachRelations(
    includeDrafts ? parsed.walks : parsed.walks.filter((w) => w.is_published),
    parsed.works,
  );
}

/**
 * 공개된 코스만 Supabase 에서 읽습니다. (RLS 도 is_published=true 만 허용하고, 여기서도 한 번 더 걸러냅니다)
 * 코스가 많아도 잘리지 않도록 SUPABASE_PAGE_SIZE 개씩 나눠서 끝까지 읽습니다.
 */
async function loadPublishedFromSupabase(): Promise<WalkWithRelations[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const worksRes = await client.from('works').select('*').order('created_at', { ascending: true }).order('id');
    if (worksRes.error) throw worksRes.error;
    const works = z.array(WorkSchema).parse(worksRes.data ?? []);

    const walks: WalkRow[] = [];
    for (let from = 0; ; from += SUPABASE_PAGE_SIZE) {
      const walksRes = await client
        .from('walks')
        .select('*, spots(*)')
        .eq('is_published', true)
        .order('created_at', { ascending: true })
        .order('id')
        .range(from, from + SUPABASE_PAGE_SIZE - 1);
      if (walksRes.error) throw walksRes.error;

      const page = z.array(WalkRowSchema).parse(walksRes.data ?? []);
      walks.push(...page.filter((w) => w.is_published));
      if ((walksRes.data ?? []).length < SUPABASE_PAGE_SIZE) break;
    }

    const merged = attachRelations(walks, works);

    if (merged.length === 0) {
      console.warn('[WalkHere] Supabase 에 공개된 코스가 없습니다. seed.sql 을 실행했는지 확인하세요. 로컬 데이터로 대체합니다.');
      return null;
    }
    return merged;
  } catch (error) {
    console.warn('[WalkHere] Supabase 조회에 실패해 로컬 데이터로 대체합니다.', error);
    return null;
  }
}

/**
 * slug 로 코스 하나만 Supabase 에서 읽습니다. (코스 상세 한 페이지를 위해 전체 코스를 읽지 않도록)
 * - 반환값 WalkWithRelations : 찾음
 * - 반환값 null              : Supabase 를 쓸 수 없거나 조회 실패, 또는 해당 slug 의 공개 코스가 없음 -> 호출한 쪽이 로컬로 대체
 */
async function loadPublishedWalkFromSupabase(slug: string): Promise<WalkWithRelations | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const walkRes = await client
      .from('walks')
      .select('*, spots(*)')
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle();
    if (walkRes.error) throw walkRes.error;
    if (!walkRes.data) return null;

    const walk = WalkRowSchema.parse(walkRes.data);
    if (!walk.is_published) return null;

    const workRes = await client.from('works').select('*').eq('id', walk.work_id).maybeSingle();
    if (workRes.error) throw workRes.error;
    if (!workRes.data) return null;

    const [attached] = attachRelations([walk], [WorkSchema.parse(workRes.data)]);
    return attached ?? null;
  } catch (error) {
    console.warn('[WalkHere] Supabase 에서 코스 하나를 읽지 못해 로컬 데이터로 대체합니다.', error);
    return null;
  }
}

/**
 * 코스 목록.
 *
 * - includeDrafts=false (기본): 공개 코스(is_published=true)만.
 *   Supabase 키가 없거나 조회가 실패하면 data/initial-walks.json 으로 자동 폴백합니다.
 * - includeDrafts=true: ?preview=true 미리보기 전용. 비공개 초안은 DB(RLS)에서 읽을 수 없으므로
 *   로컬 JSON(공개 + 비공개 전부)을 그대로 사용합니다.
 *
 * React cache 가 인자 값을 키로 쓰도록 항상 boolean 을 명시해서 호출하세요.
 */
export const getWalks = cache(async (includeDrafts: boolean): Promise<WalksResult> => {
  if (includeDrafts) {
    return { walks: loadLocal(true), source: 'local' };
  }
  const remote = await loadPublishedFromSupabase();
  if (remote) return { walks: remote, source: 'supabase' };
  return { walks: loadLocal(false), source: 'local' };
});

/**
 * slug 로 코스 한 개. 코스가 수백 개여도 상세 페이지가 전체 목록을 읽지 않도록,
 * 공개 코스는 먼저 Supabase 에서 그 코스만 조회하고 없으면 로컬 데이터에서 찾습니다.
 */
export const getWalkBySlug = cache(async (slug: string, includeDrafts: boolean): Promise<WalkWithRelations | null> => {
  if (!includeDrafts) {
    const remote = await loadPublishedWalkFromSupabase(slug);
    if (remote) return remote;
  }
  const local = loadLocal(includeDrafts);
  return local.find((w) => w.slug === slug) ?? null;
});
