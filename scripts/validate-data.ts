/**
 * data/initial-walks.json 을 Zod 스키마로 검증하고, 미확인(TODO_VERIFY / null) 항목 수를 요약합니다.
 *
 * 실행:  npm run validate:data
 *
 * 스키마 검증 외에 아래 무결성/공개 기준도 확인합니다.
 *  - work_id / walk_id 참조, order_index 중복, lat/lng 쌍
 *  - closed_days 안의 요일 중복
 *  - LANDMARK 스팟은 촬영지가 아니므로 scene_verified=true 이면 안 됨
 *  - 공개(is_published=true) 코스는 스팟마다 source_urls 가 1개 이상 있어야 함
 *  - 공개 코스에 장면 검수 전(scene_verified=false) 스팟이 섞여 있으면 경고 (오류 아님)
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
    for (const issue of result.error.issues) {
      console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exitCode = 1;
    return;
  }

  const { works, walks } = result.data;
  const workIds = new Set(works.map((w) => w.id));
  const problems: string[] = [];
  const warnings: string[] = [];

  for (const work of works) {
    if (work.theme_color === null) warnings.push(`work ${work.slug}: theme_color 없음 (slug 해시 색상으로 대체됨)`);
  }

  // 번역(ja / zh_tw): 공개 코스는 모두 채워져 있어야 하고, 비공개 초안은 비어 있어도 됩니다(en 으로 폴백).
  const isBlank = (value: string | null) => value === null || value.trim() === '';
  const publishedWorkIds = new Set(walks.filter((w) => w.is_published).map((w) => w.work_id));
  for (const work of works) {
    if (!publishedWorkIds.has(work.id)) continue;
    if (isBlank(work.title_ja)) problems.push(`work ${work.slug}: 공개 코스의 작품인데 title_ja 가 비어 있음`);
    if (isBlank(work.title_zh_tw)) problems.push(`work ${work.slug}: 공개 코스의 작품인데 title_zh_tw 가 비어 있음`);
  }

  const walkSlugs = new Set<string>();
  const spotIds = new Set<string>();

  for (const walk of walks) {
    if (walkSlugs.has(walk.slug)) problems.push(`walk ${walk.slug}: slug 중복`);
    walkSlugs.add(walk.slug);

    if (!workIds.has(walk.work_id)) problems.push(`walk ${walk.slug}: 존재하지 않는 work_id`);

    const walkTranslations: Array<[string, string | null]> = [
      ['title_ja', walk.title_ja],
      ['title_zh_tw', walk.title_zh_tw],
      ['summary_ja', walk.summary_ja],
      ['summary_zh_tw', walk.summary_zh_tw],
      ['region_ja', walk.region_ja],
      ['region_zh_tw', walk.region_zh_tw],
    ];
    for (const [name, value] of walkTranslations) {
      if (!isBlank(value)) continue;
      const message = `walk ${walk.slug}: ${name} 번역이 비어 있음 (영어로 폴백됨)`;
      if (walk.is_published) problems.push(message);
      else warnings.push(message);
    }

    const orders = new Set<number>();
    for (const spot of walk.spots) {
      if (spotIds.has(spot.id)) problems.push(`spot ${spot.id}: id 중복`);
      spotIds.add(spot.id);

      if (spot.walk_id !== walk.id) problems.push(`spot ${spot.id}: walk_id 불일치`);
      if (walk.is_published) {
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
      if (walk.is_published && spot.source_urls.length === 0) {
        problems.push(`walk ${walk.slug} / spot ${spot.id} (${spot.name_ko}): 공개 코스인데 source_urls 가 비어 있음`);
      }
    }

    const orderList = [...orders].sort((a, b) => a - b);
    if (orderList.some((value, index) => value !== index + 1)) {
      warnings.push(`walk ${walk.slug}: order_index 가 1..N 연속이 아님 (${orderList.join(', ')})`);
    }
    if (walk.is_published && walk.spots.some((s) => !s.scene_verified && s.spot_type !== 'LANDMARK')) {
      warnings.push(`walk ${walk.slug}: 공개 코스에 장면 검수 전(scene_verified=false) 스팟이 있음 (UI 에 초안 안내가 표시됨)`);
    }
  }

  if (problems.length > 0) {
    console.error('무결성 문제:');
    problems.forEach((p) => console.error(`  - ${p}`));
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
  const formats = new Map<string, number>();
  for (const walk of walks) formats.set(walk.course_format, (formats.get(walk.course_format) ?? 0) + 1);
  const spotTypes = new Map<string, number>();
  for (const spot of spots) spotTypes.set(spot.spot_type, (spotTypes.get(spot.spot_type) ?? 0) + 1);

  const fmt = (m: Map<string, number>): string =>
    [...m.entries()].map(([key, count]) => `${key} ${count}`).join(', ');

  console.log(`OK  works ${works.length} / walks ${walks.length} (공개 ${published}, 비공개 ${walks.length - published}) / spots ${spots.length}`);
  console.log(`    코스 형식: ${fmt(formats)}`);
  console.log(`    스팟 유형: ${fmt(spotTypes)}`);
  console.log(`    좌표 미입력: ${noCoords}  주소 미확인: ${todoAddress}  확인일 없음: ${noVerifiedDate}  장면 검수 전: ${sceneUnverified}`);
  console.log(`    휴무 정보 미확인(closed_days=null): ${closedUnknown}  접근 여부 UNKNOWN: ${accessUnknown}  출처 URL 없음: ${noSources}`);

  if (warnings.length > 0) {
    console.warn('경고:');
    warnings.forEach((w) => console.warn(`  - ${w}`));
  }
}

main();
