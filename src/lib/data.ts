import { cache } from 'react';
import { z } from 'zod';
import rawLocalData from '../../data/initial-walks.json';
import {
  LocalDataSchema,
  WalkRowSchema,
  WorkSchema,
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

/** 로컬 JSON. includeDrafts=false 이면 is_published=true 인 코스만 반환합니다. */
function loadLocal(includeDrafts: boolean): WalkWithRelations[] {
  const parsed = LocalDataSchema.parse(rawLocalData);
  return attachRelations(
    includeDrafts ? parsed.walks : parsed.walks.filter((w) => w.is_published),
    parsed.works,
  );
}

/** 공개된 코스만 Supabase 에서 읽습니다. (RLS 도 is_published=true 만 허용하고, 여기서도 한 번 더 걸러냅니다) */
async function loadPublishedFromSupabase(): Promise<WalkWithRelations[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const [worksRes, walksRes] = await Promise.all([
      client.from('works').select('*'),
      client
        .from('walks')
        .select('*, spots(*)')
        .eq('is_published', true)
        .order('created_at', { ascending: true }),
    ]);

    if (worksRes.error) throw worksRes.error;
    if (walksRes.error) throw walksRes.error;

    const works = z.array(WorkSchema).parse(worksRes.data ?? []);
    const walks = z.array(WalkRowSchema).parse(walksRes.data ?? []).filter((w) => w.is_published);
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

export async function getWalkBySlug(slug: string, includeDrafts: boolean): Promise<WalkWithRelations | null> {
  const { walks } = await getWalks(includeDrafts);
  return walks.find((w) => w.slug === slug) ?? null;
}
