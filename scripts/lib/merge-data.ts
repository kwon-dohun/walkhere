/**
 * data/initial-walks.json 형태(LocalData)의 두 덩어리를 합치는 공용 로직.
 * import-kcisa.ts 와 merge-batches.ts 가 함께 씁니다.
 *
 * 규칙
 *  1) 이미 있는 CURATED(사람이 검수한) 코스는 어떤 경우에도 덮어쓰지 않습니다.
 *  2) 이미 있는 PUBLIC_DATA 코스는, 들어오는 것이 CURATED 이면 항상 교체(승격)하고,
 *     들어오는 것도 PUBLIC_DATA 이면 options.replacePublicData 일 때만 교체합니다.
 *  3) 작품(work)은 id -> slug -> (정규화한 한글 제목 + 매체 + 연도) 순으로 같은 작품을 찾아 재사용합니다.
 *     이미 있는 작품 행은 수정하지 않습니다. 들어온 코스는 기존 작품의 id 로 연결됩니다.
 *  4) 코스 중복은 id -> slug 순으로 판단합니다. 스팟 id 는 전체에서 유일해야 하므로,
 *     다른 코스가 이미 쓰는 스팟 id 는 건너뜁니다.
 *  5) 코스 안에서 order_index 가 겹치면 들어온 순서대로 1..N 으로 다시 매깁니다.
 *
 * 기존 항목은 원본 객체를 그대로 유지하므로(키 순서/서식 포함) 병합해도 기존 데이터의 diff 가 생기지 않습니다.
 */
import type { LocalData } from '../../src/lib/schema';
import { normalizeKey } from './ids';

type Work = LocalData['works'][number];
type Walk = LocalData['walks'][number];
type Spot = Walk['spots'][number];

export interface MergeOptions {
  /** 이미 있는 PUBLIC_DATA 코스를, 들어오는 같은 코스(PUBLIC_DATA)로 교체할지 */
  replacePublicData: boolean;
  /** 같은 작품에 이미 CURATED 코스가 있으면 들어오는 PUBLIC_DATA 코스를 만들지 않을지 */
  skipWorksWithCurated: boolean;
}

export interface MergeReport {
  addedWorks: number;
  reusedWorks: number;
  addedWalks: number;
  upgradedWalks: number;
  replacedWalks: number;
  addedSpots: number;
  /** CURATED 코스가 이미 있어 건너뛴 들어온 코스 (slug) */
  protectedCurated: string[];
  /** 이미 있어서 건너뛴 코스 (slug) — replacePublicData=false 일 때 */
  skippedExisting: string[];
  /** 같은 작품에 CURATED 코스가 있어 만들지 않은 PUBLIC_DATA 코스 (slug) */
  skippedCuratedWork: string[];
  /** 연결할 작품이 없어 버린 코스 (slug) */
  droppedNoWork: string[];
  /** 건너뛴 스팟 사유 */
  droppedSpots: string[];
  /** order_index 를 다시 매긴 코스 (slug) */
  renumbered: string[];
}

export interface MergeResult {
  data: LocalData;
  report: MergeReport;
}

export function tierOf(walk: Pick<Walk, 'data_tier'>): 'CURATED' | 'PUBLIC_DATA' {
  return walk.data_tier === 'PUBLIC_DATA' ? 'PUBLIC_DATA' : 'CURATED';
}

function titleKey(work: Pick<Work, 'title_ko' | 'media_type'>): string {
  return `${normalizeKey(work.title_ko)}|${work.media_type}`;
}

/** 연도가 둘 다 있으면 같아야 같은 작품으로 봅니다 (제목이 같은 리메이크 작품을 구분). 하나라도 비어 있으면 통과 */
function yearsCompatible(a: number | null, b: number | null): boolean {
  return a === null || b === null || a === b;
}

export function mergeData(base: LocalData, incoming: LocalData, options: MergeOptions): MergeResult {
  const report: MergeReport = {
    addedWorks: 0,
    reusedWorks: 0,
    addedWalks: 0,
    upgradedWalks: 0,
    replacedWalks: 0,
    addedSpots: 0,
    protectedCurated: [],
    skippedExisting: [],
    skippedCuratedWork: [],
    droppedNoWork: [],
    droppedSpots: [],
    renumbered: [],
  };

  const works: Work[] = [...base.works];
  const walks: Walk[] = [...base.walks];

  /* ---------- 작품 ---------- */
  const workById = new Map<string, Work>();
  const workBySlug = new Map<string, Work>();
  const workByTitle = new Map<string, Work[]>();
  const indexWork = (work: Work) => {
    workById.set(work.id, work);
    workBySlug.set(work.slug, work);
    const key = titleKey(work);
    const list = workByTitle.get(key);
    if (list) list.push(work);
    else workByTitle.set(key, [work]);
  };
  works.forEach(indexWork);

  /** 들어온 작품 id -> 최종 작품 id */
  const workIdMap = new Map<string, string>();
  for (const work of incoming.works) {
    const match =
      workById.get(work.id) ??
      workBySlug.get(work.slug) ??
      workByTitle.get(titleKey(work))?.find((candidate) => yearsCompatible(candidate.release_year, work.release_year));
    if (match) {
      workIdMap.set(work.id, match.id);
      report.reusedWorks += 1;
    } else {
      works.push(work);
      indexWork(work);
      workIdMap.set(work.id, work.id);
      report.addedWorks += 1;
    }
  }

  /* ---------- 코스 / 스팟 ---------- */
  const walkIndexById = new Map<string, number>();
  const walkIndexBySlug = new Map<string, number>();
  const indexWalk = (walk: Walk, index: number) => {
    walkIndexById.set(walk.id, index);
    walkIndexBySlug.set(walk.slug, index);
  };
  walks.forEach(indexWalk);

  /** 스팟 id -> 그 스팟을 가진 코스 id (스팟 id 는 전체에서 유일) */
  const spotOwner = new Map<string, string>();
  for (const walk of walks) for (const spot of walk.spots) spotOwner.set(spot.id, walk.id);

  const curatedWorkIds = new Set(walks.filter((w) => tierOf(w) === 'CURATED').map((w) => w.work_id));

  const prepareSpots = (walk: Walk, finalWalkId: string): Spot[] => {
    const seen = new Set<string>();
    const kept: Spot[] = [];
    for (const spot of walk.spots) {
      if (seen.has(spot.id)) {
        report.droppedSpots.push(`${walk.slug}: 같은 코스 안에서 스팟 id 중복 (${spot.name_ko})`);
        continue;
      }
      const owner = spotOwner.get(spot.id);
      if (owner !== undefined && owner !== finalWalkId) {
        report.droppedSpots.push(`${walk.slug}: 스팟 id 가 다른 코스에서 이미 쓰입니다 (${spot.name_ko})`);
        continue;
      }
      seen.add(spot.id);
      kept.push({ ...spot, walk_id: finalWalkId });
    }

    const orders = new Set(kept.map((spot) => spot.order_index));
    if (orders.size !== kept.length) {
      // order_index 가 겹치면 들어온 순서(order_index 오름차순, 같으면 원래 순서)대로 1..N 을 다시 매깁니다.
      const sorted = kept
        .map((spot, position) => ({ spot, position }))
        .sort((a, b) => a.spot.order_index - b.spot.order_index || a.position - b.position)
        .map(({ spot }, index) => ({ ...spot, order_index: index + 1 }));
      report.renumbered.push(walk.slug);
      return sorted;
    }
    return kept;
  };

  for (const walk of incoming.walks) {
    const workId = workIdMap.get(walk.work_id) ?? (workById.has(walk.work_id) ? walk.work_id : undefined);
    if (workId === undefined) {
      report.droppedNoWork.push(walk.slug);
      continue;
    }

    const existingIndex = walkIndexById.get(walk.id) ?? walkIndexBySlug.get(walk.slug);
    const incomingTier = tierOf(walk);

    if (existingIndex !== undefined) {
      const existing = walks[existingIndex];
      const existingTier = tierOf(existing);

      if (existingTier === 'CURATED') {
        report.protectedCurated.push(walk.slug);
        continue;
      }
      if (incomingTier === 'PUBLIC_DATA' && !options.replacePublicData) {
        report.skippedExisting.push(walk.slug);
        continue;
      }

      // 기존 행의 id 를 유지해야 DB 에 중복 코스가 생기지 않습니다.
      for (const spot of existing.spots) spotOwner.delete(spot.id);
      const spots = prepareSpots(walk, existing.id);
      const slugTakenByOther = walkIndexBySlug.get(walk.slug);
      const replacement: Walk = {
        ...walk,
        id: existing.id,
        slug: slugTakenByOther !== undefined && slugTakenByOther !== existingIndex ? existing.slug : walk.slug,
        work_id: workId,
        spots,
      };
      walks[existingIndex] = replacement;
      indexWalk(replacement, existingIndex);
      for (const spot of spots) spotOwner.set(spot.id, replacement.id);
      report.addedSpots += spots.length;
      if (incomingTier === 'CURATED') {
        report.upgradedWalks += 1;
        curatedWorkIds.add(workId);
      } else {
        report.replacedWalks += 1;
      }
      continue;
    }

    if (options.skipWorksWithCurated && incomingTier === 'PUBLIC_DATA' && curatedWorkIds.has(workId)) {
      report.skippedCuratedWork.push(walk.slug);
      continue;
    }

    const spots = prepareSpots(walk, walk.id);
    const added: Walk = { ...walk, work_id: workId, spots };
    walks.push(added);
    indexWalk(added, walks.length - 1);
    for (const spot of spots) spotOwner.set(spot.id, added.id);
    report.addedWalks += 1;
    report.addedSpots += spots.length;
    if (incomingTier === 'CURATED') curatedWorkIds.add(workId);
  }

  return { data: { works, walks }, report };
}

/** 사람이 읽는 병합 요약 (콘솔 출력용) */
export function describeReport(report: MergeReport): string[] {
  const lines: string[] = [];
  lines.push(`작품: 새로 ${report.addedWorks} / 기존 작품 재사용 ${report.reusedWorks}`);
  lines.push(
    `코스: 새로 ${report.addedWalks} / 공공데이터 코스 교체 ${report.replacedWalks} / 검수 코스로 승격 ${report.upgradedWalks}`,
  );
  lines.push(`추가·갱신된 스팟: ${report.addedSpots}`);

  const listed = (label: string, items: string[]) => {
    if (items.length === 0) return;
    const head = items.slice(0, 10).join(', ');
    lines.push(`${label} ${items.length}건: ${head}${items.length > 10 ? ` ... 외 ${items.length - 10}건` : ''}`);
  };
  listed('CURATED 보호(덮어쓰지 않고 건너뜀)', report.protectedCurated);
  listed('이미 있어 건너뜀', report.skippedExisting);
  listed('같은 작품의 검수 코스가 있어 건너뜀', report.skippedCuratedWork);
  listed('연결할 작품이 없어 버림', report.droppedNoWork);
  listed('order_index 재정렬', report.renumbered);
  listed('건너뛴 스팟', report.droppedSpots);
  return lines;
}
