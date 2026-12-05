/**
 * data/initial-walks.json 을 Zod 스키마로 검증하고, 미확인(TODO_VERIFY / null) 항목 수를 요약합니다.
 *
 * 실행:  npm run validate:data
 *
 * 스키마 검증 외에 아래 무결성/공개 기준도 확인합니다.
 *  - work / walk slug·id 중복, work_id / walk_id 참조, order_index 중복, lat/lng 쌍
 *  - closed_days 안의 요일 중복
 *  - LANDMARK 스팟은 촬영지가 아니므로 scene_verified=true 이면 안 됨
 *
 * 데이터 등급(data_tier)에 따라 기준이 다릅니다.
 *  - CURATED (사람이 검수한 코스)
 *      공개(is_published=true) 코스는 ja / zh_tw 번역이 모두 채워져 있어야 하고,
 *      스팟마다 source_urls 가 1개 이상 있어야 합니다. (장면 검수 전 스팟이 섞이면 경고)
 *  - PUBLIC_DATA (공공데이터 기반 자동 생성 코스, 현장 미검수)
 *      번역·출처 URL 은 요구하지 않습니다 (화면에 "현장 미검수" 배지가 붙고 영어/한국어로 폴백).
 *      대신 스팟의 scene_verified 는 반드시 false 여야 합니다 (검수하지 않은 데이터를 검수됨으로 표시하면 안 됨).
 *      코스가 수백 개이므로 코스별 경고는 개별 줄 대신 개수로 요약합니다.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LocalDataSchema, TODO_VERIFY } from '../src/lib/schema';

function main(): void {
  const filePath = resolve(process.cwd(), 'data/initial-walks.json');
  const raw: unknown = JSON.parse(readFileSync(filePath, 'utf8'));
  const result = LocalDataSchema.safeParse(raw);

  if (!result.success) {
    console.error('검증 실패:');
    for (const issue of result.error.issues.slice(0, 50)) {
      console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
    if (result.error.issues.length > 50) console.error(`  ... 외 ${result.error.issues.length - 50}건`);
    process.exitCode = 1;
    return;
  }

  const { works, walks } = result.data;
  const problems: string[] = [];
  const warnings: string[] = [];

  const workIds = new Set<string>();
  const workSlugs = new Set<string>();
  for (const work of works) {
    if (workIds.has(work.id)) problems.push(`work ${work.slug}: id 중복 (${work.id})`);
    workIds.add(work.id);
    if (workSlugs.has(work.slug)) problems.push(`work ${work.slug}: slug 중복`);
    workSlugs.add(work.slug);
  }

  // 번역(ja / zh_tw): 공개된 CURATED 코스는 모두 채워져 있어야 하고, 초안이나 PUBLIC_DATA 는 비어 있어도 됩니다(en 으로 폴백).
  const isBlank = (value: string | null) => value === null || value.trim() === '';
  const curatedPublishedWorkIds = new Set(
    walks.filter((w) => w.is_published && w.data_tier === 'CURATED').map((w) => w.work_id),
  );
  const publishedWorkIds = new Set(walks.filter((w) => w.is_published).map((w) => w.work_id));
  let worksWithoutThemeColor = 0;
  for (const work of works) {
    if (work.theme_color === null && publishedWorkIds.has(work.id)) worksWithoutThemeColor += 1;
    if (!curatedPublishedWorkIds.has(work.id)) continue;
    if (isBlank(work.title_ja)) problems.push(`work ${work.slug}: 공개 코스의 작품인데 title_ja 가 비어 있음`);
    if (isBlank(work.title_zh_tw)) problems.push(`work ${work.slug}: 공개 코스의 작품인데 title_zh_tw 가 비어 있음`);
  }
  if (worksWithoutThemeColor > 0) {
    warnings.push(`공개 코스의 작품 ${worksWithoutThemeColor}개: theme_color 없음 (slug 해시 색상으로 대체됨)`);
  }

  const walkSlugs = new Set<string>();
  const walkIds = new Set<string>();
  const spotIds = new Set<string>();

  // PUBLIC_DATA 코스는 개수가 많으므로 경고를 합산합니다.
  let publicOrderGaps = 0;
  let publicTrending = 0;
  let publicNotCollection = 0;

  for (const walk of walks) {
    const curated = walk.data_tier === 'CURATED';

    if (walkSlugs.has(walk.slug)) problems.push(`walk ${walk.slug}: slug 중복`);
    walkSlugs.add(walk.slug);
    if (walkIds.has(walk.id)) problems.push(`walk ${walk.slug}: id 중복 (${walk.id})`);
    walkIds.add(walk.id);

    if (!workIds.has(walk.work_id)) problems.push(`walk ${walk.slug}: 존재하지 않는 work_id`);

    if (!curated) {
      if (walk.is_trending) publicTrending += 1;
      if (walk.course_format !== 'SPOT_COLLECTION') publicNotCollection += 1;
    }

    const walkTranslations: Array<[string, string | null]> = [
      ['title_ja', walk.title_ja],
      ['title_zh_tw', walk.title_zh_tw],
      ['summary_ja', walk.summary_ja],
      ['summary_zh_tw', walk.summary_zh_tw],
      ['region_ja', walk.region_ja],
      ['region_zh_tw', walk.region_zh_tw],
    ];
    if (curated) {
      for (const [name, value] of walkTranslations) {
        if (!isBlank(value)) continue;
        const message = `walk ${walk.slug}: ${name} 번역이 비어 있음 (영어로 폴백됨)`;
        if (walk.is_published) problems.push(message);
        else warnings.push(message);
      }
    }

    const orders = new Set<number>();
    for (const spot of walk.spots) {
      if (spotIds.has(spot.id)) problems.push(`spot ${spot.id}: id 중복`);
      spotIds.add(spot.id);

      if (spot.walk_id !== walk.id) problems.push(`spot ${spot.id}: walk_id 불일치`);
      if (curated && walk.is_published) {
        const spotTranslations: Array<[string, string | null]> = [
          ['name_ja', spot.name_ja],
          ['name_zh_tw', spot.name_zh_tw],
          ['scene_ja', spot.scene_ja],
          ['scene_zh_tw', spot.scene_zh_tw],
          ['photo_tip_ja', spot.photo_tip_ja],
          ['photo_tip_zh_tw', spot.photo_tip_zh_tw],
        ];
        for (const [name, value] of spotTranslations) {
          if (isBlank(value)) problems.push(`walk ${walk.slug} / spot ${spot.id} (${spot.name_ko}): 공개 코스인데 ${name} 가 비어 있음`);
        }
      }
      if (orders.has(spot.order_index)) problems.push(`walk ${walk.slug}: order_index 중복 (${spot.order_index})`);
      orders.add(spot.order_index);
      if ((spot.lat === null) !== (spot.lng === null)) problems.push(`spot ${spot.id}: lat/lng 둘 중 하나만 존재`);

      if (spot.closed_days !== null && new Set(spot.closed_days).size !== spot.closed_days.length) {
        problems.push(`spot ${spot.id} (${spot.name_ko}): closed_days 에 중복된 요일이 있음`);
      }
      if (spot.spot_type === 'LANDMARK' && spot.scene_verified) {
        problems.push(`spot ${spot.id} (${spot.name_ko}): LANDMARK 는 촬영지가 아니므로 scene_verified=true 일 수 없음`);
      }
      if (curated && walk.is_published && spot.source_urls.length === 0) {
        problems.push(`walk ${walk.slug} / spot ${spot.id} (${spot.name_ko}): 공개 코스인데 source_urls 가 비어 있음`);
      }
      if (!curated && spot.scene_verified) {
        problems.push(
          `walk ${walk.slug} / spot ${spot.id} (${spot.name_ko}): PUBLIC_DATA 코스(현장 미검수)의 스팟은 scene_verified=true 일 수 없음`,
        );
      }
    }

    const orderList = [...orders].sort((a, b) => a - b);
    const hasGap = orderList.some((value, index) => value !== index + 1);
    if (hasGap) {
      if (curated) warnings.push(`walk ${walk.slug}: order_index 가 1..N 연속이 아님 (${orderList.slice(0, 20).join(', ')})`);
      else publicOrderGaps += 1;
    }
    if (curated && walk.is_published && walk.spots.some((s) => !s.scene_verified && s.spot_type !== 'LANDMARK')) {
      warnings.push(`walk ${walk.slug}: 공개 코스에 장면 검수 전(scene_verified=false) 스팟이 있음 (UI 에 초안 안내가 표시됨)`);
    }
  }

  if (publicOrderGaps > 0) warnings.push(`PUBLIC_DATA 코스 ${publicOrderGaps}개: order_index 가 1..N 연속이 아님`);
  if (publicTrending > 0) warnings.push(`PUBLIC_DATA 코스 ${publicTrending}개가 is_trending=true 입니다 (홈 상단 "지금 뜨는 코스"에는 검수한 코스를 권장)`);
  if (publicNotCollection > 0) {
    warnings.push(`PUBLIC_DATA 코스 ${publicNotCollection}개의 course_format 이 SPOT_COLLECTION 이 아닙니다 (자동 생성 코스는 동선을 만들지 않는 SPOT_COLLECTION 을 권장)`);
  }

  if (problems.length > 0) {
    console.error(`무결성 문제 ${problems.length}건:`);
    problems.slice(0, 100).forEach((p) => console.error(`  - ${p}`));
    if (problems.length > 100) console.error(`  ... 외 ${problems.length - 100}건`);
    process.exitCode = 1;
    return;
  }

  const spots = walks.flatMap((w) => w.spots);
  const noCoords = spots.filter((s) => s.lat === null || s.lng === null).length;
  const todoAddress = spots.filter((s) => s.address_ko === TODO_VERIFY || s.address_ko === null).length;
  const noVerifiedDate = spots.filter((s) => s.last_verified_at === null).length;
  const sceneUnverified = spots.filter((s) => !s.scene_verified).length;
  const closedUnknown = spots.filter((s) => s.closed_days === null).length;
  const accessUnknown = spots.filter((s) => s.access_status === 'UNKNOWN').length;
  const noSources = spots.filter((s) => s.source_urls.length === 0).length;

  const published = walks.filter((w) => w.is_published).length;
  const count = (items: string[]): Map<string, number> => {
    const map = new Map<string, number>();
    for (const item of items) map.set(item, (map.get(item) ?? 0) + 1);
    return map;
  };
  const formats = count(walks.map((w) => w.course_format));
  const tiers = count(walks.map((w) => w.data_tier));
  const spotTypes = count(spots.map((s) => s.spot_type));

  const fmt = (m: Map<string, number>): string =>
    [...m.entries()].map(([key, n]) => `${key} ${n}`).join(', ');

  console.log(`OK  works ${works.length} / walks ${walks.length} (공개 ${published}, 비공개 ${walks.length - published}) / spots ${spots.length}`);
  console.log(`    데이터 등급: ${fmt(tiers)}`);
  console.log(`    코스 형식: ${fmt(formats)}`);
  console.log(`    스팟 유형: ${fmt(spotTypes)}`);
  console.log(`    좌표 미입력: ${noCoords}  주소 미확인: ${todoAddress}  확인일 없음: ${noVerifiedDate}  장면 검수 전: ${sceneUnverified}`);
  console.log(`    휴무 정보 미확인(closed_days=null): ${closedUnknown}  접근 여부 UNKNOWN: ${accessUnknown}  출처 URL 없음: ${noSources}`);

  if (warnings.length > 0) {
    console.warn(`경고 ${warnings.length}건:`);
    warnings.slice(0, 100).forEach((w) => console.warn(`  - ${w}`));
    if (warnings.length > 100) console.warn(`  ... 외 ${warnings.length - 100}건`);
  }
}

main();
