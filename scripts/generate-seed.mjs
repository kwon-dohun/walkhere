// data/initial-walks.json  ->  supabase/seed.sql 생성기 (Node 18+, 의존성 없음)
//
// 사용법:  npm run generate:seed
//
// JSON 이 단일 원본(source of truth)이고, seed.sql 은 여기서 생성됩니다.
// JSON 을 수정했다면 이 스크립트를 다시 실행해 seed.sql 을 갱신하세요.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const inputPath = resolve(root, 'data/initial-walks.json');
const outputPath = resolve(root, 'supabase/seed.sql');

const data = JSON.parse(readFileSync(inputPath, 'utf8'));

/** SQL 리터럴 변환 (문자열은 작은따옴표 이스케이프) */
function lit(value) {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`Invalid number: ${value}`);
    return String(value);
  }
  return `'${String(value).replace(/'/g, "''")}'`;
}

/** text[] 리터럴 변환. null -> null::text[], [] -> '{}'::text[], 그 외 -> array['a','b']::text[] */
function textArray(values) {
  if (values === null || values === undefined) return 'null::text[]';
  if (!Array.isArray(values)) throw new Error(`Invalid text[]: ${JSON.stringify(values)}`);
  if (values.length === 0) return "'{}'::text[]";
  return `array[${values.map((v) => lit(v)).join(', ')}]::text[]`;
}

function row(values) {
  return `  (${values.join(', ')})`;
}

const lines = [];
lines.push('-- ============================================================');
lines.push('-- WalkHere MVP - seed.sql');
lines.push('-- 자동 생성 파일입니다. (scripts/generate-seed.mjs  <-  data/initial-walks.json)');
lines.push('-- 001_init.sql 을 먼저 실행한 뒤, Supabase SQL Editor 에 통째로 붙여넣고 Run 하세요.');
lines.push('-- 여러 번 실행해도 안전합니다 (on conflict do update).');
lines.push('-- lat/lng 가 NULL 이거나 값이 TODO_VERIFY 인 항목은 data/VERIFY_CHECKLIST.md 로 검증하세요.');
lines.push('-- ============================================================');
lines.push('');
lines.push('begin;');
lines.push('');

// works
lines.push('-- works');
lines.push(
  'insert into public.works (id, slug, title_ko, title_en, title_ja, title_zh_tw, media_type, release_year, description_ko, description_en, theme_color) values',
);
lines.push(
  data.works
    .map((w) =>
      row([
        lit(w.id),
        lit(w.slug),
        lit(w.title_ko),
        lit(w.title_en),
        lit(w.title_ja ?? null),
        lit(w.title_zh_tw ?? null),
        lit(w.media_type),
        lit(w.release_year),
        lit(w.description_ko),
        lit(w.description_en),
        lit(w.theme_color ?? null),
      ]),
    )
    .join(',\n'),
);
lines.push('on conflict (id) do update set');
lines.push('  slug = excluded.slug,');
lines.push('  title_ko = excluded.title_ko,');
lines.push('  title_en = excluded.title_en,');
lines.push('  title_ja = excluded.title_ja,');
lines.push('  title_zh_tw = excluded.title_zh_tw,');
lines.push('  media_type = excluded.media_type,');
lines.push('  release_year = excluded.release_year,');
lines.push('  description_ko = excluded.description_ko,');
lines.push('  description_en = excluded.description_en,');
lines.push('  theme_color = excluded.theme_color;');
lines.push('');

// walks
lines.push('-- walks');
lines.push(
  'insert into public.walks (id, slug, work_id, title_ko, title_en, title_ja, title_zh_tw, summary_ko, summary_en, summary_ja, summary_zh_tw, region_key, region_ko, region_en, region_ja, region_zh_tw, duration_min, distance_km, difficulty, transport_note_ko, transport_note_en, course_format, is_trending, is_published) values',
);
lines.push(
  data.walks
    .map((w) =>
      row([
        lit(w.id),
        lit(w.slug),
        lit(w.work_id),
        lit(w.title_ko),
        lit(w.title_en),
        lit(w.title_ja ?? null),
        lit(w.title_zh_tw ?? null),
        lit(w.summary_ko),
        lit(w.summary_en),
        lit(w.summary_ja ?? null),
        lit(w.summary_zh_tw ?? null),
        lit(w.region_key),
        lit(w.region_ko),
        lit(w.region_en),
        lit(w.region_ja ?? null),
        lit(w.region_zh_tw ?? null),
        lit(w.duration_min),
        lit(w.distance_km),
        lit(w.difficulty),
        lit(w.transport_note_ko),
        lit(w.transport_note_en),
        lit(w.course_format),
        lit(w.is_trending),
        lit(w.is_published),
      ]),
    )
    .join(',\n'),
);
lines.push('on conflict (id) do update set');
lines.push('  slug = excluded.slug,');
lines.push('  work_id = excluded.work_id,');
lines.push('  title_ko = excluded.title_ko,');
lines.push('  title_en = excluded.title_en,');
lines.push('  summary_ko = excluded.summary_ko,');
lines.push('  title_ja = excluded.title_ja,');
lines.push('  title_zh_tw = excluded.title_zh_tw,');
lines.push('  summary_en = excluded.summary_en,');
lines.push('  summary_ja = excluded.summary_ja,');
lines.push('  summary_zh_tw = excluded.summary_zh_tw,');
lines.push('  region_key = excluded.region_key,');
lines.push('  region_ko = excluded.region_ko,');
lines.push('  region_en = excluded.region_en,');
lines.push('  region_ja = excluded.region_ja,');
lines.push('  region_zh_tw = excluded.region_zh_tw,');
lines.push('  duration_min = excluded.duration_min,');
lines.push('  distance_km = excluded.distance_km,');
lines.push('  difficulty = excluded.difficulty,');
lines.push('  transport_note_ko = excluded.transport_note_ko,');
lines.push('  transport_note_en = excluded.transport_note_en,');
lines.push('  course_format = excluded.course_format,');
lines.push('  is_trending = excluded.is_trending,');
lines.push('  is_published = excluded.is_published;');
lines.push('');

// spots
const spots = data.walks.flatMap((w) => w.spots);
const walkIdList = data.walks.map((w) => lit(w.id)).join(', ');
lines.push('-- spots: (walk_id, order_index) 유니크 충돌을 피하려고 기존 순서를 먼저 밀어냅니다');
lines.push(`update public.spots set order_index = order_index + 1000 where walk_id in (${walkIdList});`);
lines.push('');
lines.push('-- spots');
lines.push(
  'insert into public.spots (id, walk_id, order_index, name_ko, name_en, name_ja, name_zh_tw, address_ko, address_en, lat, lng, spot_type, site_status, last_verified_at, scene_ko, scene_en, scene_ja, scene_zh_tw, scene_verified, photo_tip_ko, photo_tip_en, photo_tip_ja, photo_tip_zh_tw, hours_info, admission_fee, closed_days, source_urls, access_status) values',
);
lines.push(
  spots
    .map((s) =>
      row([
        lit(s.id),
        lit(s.walk_id),
        lit(s.order_index),
        lit(s.name_ko),
        lit(s.name_en),
        lit(s.name_ja ?? null),
        lit(s.name_zh_tw ?? null),
        lit(s.address_ko),
        lit(s.address_en),
        lit(s.lat),
        lit(s.lng),
        lit(s.spot_type),
        lit(s.site_status),
        s.last_verified_at === null ? 'null' : `${lit(s.last_verified_at)}::date`,
        lit(s.scene_ko),
        lit(s.scene_en),
        lit(s.scene_ja ?? null),
        lit(s.scene_zh_tw ?? null),
        lit(s.scene_verified),
        lit(s.photo_tip_ko),
        lit(s.photo_tip_en),
        lit(s.photo_tip_ja ?? null),
        lit(s.photo_tip_zh_tw ?? null),
        lit(s.hours_info),
        lit(s.admission_fee),
        textArray(s.closed_days),
        textArray(s.source_urls),
        lit(s.access_status),
      ]),
    )
    .join(',\n'),
);
lines.push('on conflict (id) do update set');
lines.push('  walk_id = excluded.walk_id,');
lines.push('  order_index = excluded.order_index,');
lines.push('  name_ko = excluded.name_ko,');
lines.push('  name_en = excluded.name_en,');
lines.push('  name_ja = excluded.name_ja,');
lines.push('  name_zh_tw = excluded.name_zh_tw,');
lines.push('  address_ko = excluded.address_ko,');
lines.push('  address_en = excluded.address_en,');
lines.push('  lat = excluded.lat,');
lines.push('  lng = excluded.lng,');
lines.push('  spot_type = excluded.spot_type,');
lines.push('  site_status = excluded.site_status,');
lines.push('  last_verified_at = excluded.last_verified_at,');
lines.push('  scene_ko = excluded.scene_ko,');
lines.push('  scene_en = excluded.scene_en,');
lines.push('  scene_ja = excluded.scene_ja,');
lines.push('  scene_zh_tw = excluded.scene_zh_tw,');
lines.push('  scene_verified = excluded.scene_verified,');
lines.push('  photo_tip_ko = excluded.photo_tip_ko,');
lines.push('  photo_tip_en = excluded.photo_tip_en,');
lines.push('  photo_tip_ja = excluded.photo_tip_ja,');
lines.push('  photo_tip_zh_tw = excluded.photo_tip_zh_tw,');
lines.push('  hours_info = excluded.hours_info,');
lines.push('  admission_fee = excluded.admission_fee,');
lines.push('  closed_days = excluded.closed_days,');
lines.push('  source_urls = excluded.source_urls,');
lines.push('  access_status = excluded.access_status;');
lines.push('');
lines.push('-- JSON에서 제거된 스팟 정리');
lines.push(
  `delete from public.spots where walk_id in (${walkIdList}) and id not in (${spots.map((s) => lit(s.id)).join(', ')});`,
);
lines.push('');
lines.push('commit;');
lines.push('');

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, lines.join('\n'), 'utf8');
console.log(
  `seed.sql 생성 완료: works ${data.works.length}, walks ${data.walks.length}, spots ${spots.length} -> ${outputPath}`,
);
