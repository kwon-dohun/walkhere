// data/initial-walks.json  ->  supabase/seed.sql 생성기 (Node 18+, 의존성 없음)
//
// 사용법:  npm run generate:seed
//
// JSON 이 단일 원본(source of truth)이고, seed.sql 은 여기서 생성됩니다.
// JSON 을 수정했다면 이 스크립트를 다시 실행해 seed.sql 을 갱신하세요.
//
// 대량 데이터(v4.1):
//  - INSERT 는 INSERT_CHUNK 행씩 나눠서 여러 문장으로 만듭니다.
//  - 스팟이 SPOTS_PER_FILE 개를 넘으면 파일을 나눕니다.
//      supabase/seed.sql                      works + walks
//      supabase/seed-spots/seed-spots-001.sql 스팟 (코스 단위로 묶어서 나눔, 한 코스의 스팟은 한 파일에만 들어감)
//    Supabase SQL Editor 에서 seed.sql 을 먼저 실행하고, seed-spots 폴더의 파일을 번호 순서대로 실행하세요.
//  - 스팟이 적으면 예전처럼 seed.sql 한 파일에 모두 들어갑니다.

import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const inputPath = resolve(root, 'data/initial-walks.json');
const outputPath = resolve(root, 'supabase/seed.sql');
const partsDir = resolve(root, 'supabase/seed-spots');

/** INSERT 문 하나에 넣을 최대 행 수 */
const INSERT_CHUNK = 300;
/** 스팟이 이 수를 넘으면 seed-spots/ 로 파일을 나눕니다 */
const SPOTS_PER_FILE = 1000;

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

/**
 * upsert 문을 INSERT_CHUNK 행씩 나눠서 만듭니다.
 * columns 의 첫 번째 컬럼은 반드시 id 입니다 (on conflict 대상). 나머지는 모두 excluded 값으로 갱신합니다.
 */
function upsertStatements(table, columns, valueRows) {
  const statements = [];
  const updateSet = columns
    .slice(1)
    .map((column) => `  ${column} = excluded.${column}`)
    .join(',\n');
  for (let start = 0; start < valueRows.length; start += INSERT_CHUNK) {
    const chunk = valueRows.slice(start, start + INSERT_CHUNK);
    statements.push(
      [
        `insert into public.${table} (${columns.join(', ')}) values`,
        chunk.map((values) => row(values)).join(',\n'),
        'on conflict (id) do update set',
        `${updateSet};`,
        '',
      ].join('\n'),
    );
  }
  return statements;
}

const WORK_COLUMNS = [
  'id',
  'slug',
  'title_ko',
  'title_en',
  'title_ja',
  'title_zh_tw',
  'media_type',
  'release_year',
  'description_ko',
  'description_en',
  'theme_color',
];

const WALK_COLUMNS = [
  'id',
  'slug',
  'work_id',
  'title_ko',
  'title_en',
  'title_ja',
  'title_zh_tw',
  'summary_ko',
  'summary_en',
  'summary_ja',
  'summary_zh_tw',
  'region_key',
  'region_ko',
  'region_en',
  'region_ja',
  'region_zh_tw',
  'duration_min',
  'distance_km',
  'difficulty',
  'transport_note_ko',
  'transport_note_en',
  'course_format',
  'data_tier',
  'is_trending',
  'is_published',
];

const SPOT_COLUMNS = [
  'id',
  'walk_id',
  'order_index',
  'name_ko',
  'name_en',
  'name_ja',
  'name_zh_tw',
  'address_ko',
  'address_en',
  'lat',
  'lng',
  'spot_type',
  'site_status',
  'last_verified_at',
  'scene_ko',
  'scene_en',
  'scene_ja',
  'scene_zh_tw',
  'scene_verified',
  'photo_tip_ko',
  'photo_tip_en',
  'photo_tip_ja',
  'photo_tip_zh_tw',
  'hours_info',
  'admission_fee',
  'closed_days',
  'source_urls',
  'access_status',
];

function workValues(w) {
  return [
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
  ];
}

function walkValues(w) {
  return [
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
    // 이전 버전 JSON 에는 data_tier 가 없으므로 CURATED 로 취급합니다.
    lit(w.data_tier ?? 'CURATED'),
    lit(w.is_trending),
    lit(w.is_published),
  ];
}

function spotValues(s) {
  return [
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
  ];
}

/** 주어진 코스들의 스팟을 올리는 SQL 조각 (순서 밀어내기 -> upsert -> JSON 에서 사라진 스팟 정리) */
function spotsSection(walks) {
  const parts = [];
  const spots = walks.flatMap((w) => w.spots);
  if (walks.length === 0) return parts;

  const walkIdList = walks.map((w) => lit(w.id)).join(', ');
  parts.push('-- spots: (walk_id, order_index) 유니크 충돌을 피하려고 기존 순서를 먼저 밀어냅니다');
  parts.push(`update public.spots set order_index = order_index + 1000000 where walk_id in (${walkIdList});`);
  parts.push('');
  parts.push('-- spots');
  if (spots.length > 0) {
    parts.push(...upsertStatements('spots', SPOT_COLUMNS, spots.map(spotValues)));
  }
  parts.push('-- JSON에서 제거된 스팟 정리');
  if (spots.length > 0) {
    parts.push(
      `delete from public.spots where walk_id in (${walkIdList}) and id not in (${spots.map((s) => lit(s.id)).join(', ')});`,
    );
  } else {
    parts.push(`delete from public.spots where walk_id in (${walkIdList});`);
  }
  parts.push('');
  return parts;
}

function header(title, extra) {
  return [
    '-- ============================================================',
    `-- WalkHere - ${title}`,
    '-- 자동 생성 파일입니다. (scripts/generate-seed.mjs  <-  data/initial-walks.json)',
    ...extra,
    '-- ============================================================',
    '',
  ];
}

const allSpots = data.walks.flatMap((w) => w.spots);
const splitSpots = allSpots.length > SPOTS_PER_FILE;

/* ---------------- seed.sql : works + walks (+ 작은 데이터면 스팟까지) ---------------- */
const main = header('seed.sql', [
  '-- 001_init.sql 을 먼저 실행한 뒤, Supabase SQL Editor 에 통째로 붙여넣고 Run 하세요.',
  '-- 여러 번 실행해도 안전합니다 (on conflict do update).',
  '-- lat/lng 가 NULL 이거나 값이 TODO_VERIFY 인 항목은 data/VERIFY_CHECKLIST.md 로 검증하세요.',
  ...(splitSpots
    ? [
        '-- 스팟이 많아 파일을 나눴습니다. 이 파일(works + walks)을 먼저 실행하고,',
        '-- supabase/seed-spots/ 폴더의 seed-spots-001.sql, 002, ... 를 번호 순서대로 실행하세요.',
      ]
    : []),
]);
main.push('begin;', '');
main.push('-- works');
main.push(...upsertStatements('works', WORK_COLUMNS, data.works.map(workValues)));
main.push('-- walks');
main.push(...upsertStatements('walks', WALK_COLUMNS, data.walks.map(walkValues)));
if (!splitSpots) main.push(...spotsSection(data.walks));
main.push('commit;', '');

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, main.join('\n'), 'utf8');

/* ---------------- seed-spots/*.sql : 스팟이 많을 때 코스 단위로 분할 ---------------- */
// 이전에 만든 조각 파일이 남아 있으면 새 결과와 섞이므로 먼저 지웁니다 (seed-spots-숫자.sql 파일만).
if (existsSync(partsDir)) {
  for (const name of readdirSync(partsDir)) {
    if (/^seed-spots-\d+\.sql$/.test(name)) unlinkSync(resolve(partsDir, name));
  }
}

let partCount = 0;
if (splitSpots) {
  mkdirSync(partsDir, { recursive: true });
  /** @type {typeof data.walks[]} */
  const groups = [];
  let current = [];
  let currentSpots = 0;
  for (const walk of data.walks) {
    if (current.length > 0 && currentSpots + walk.spots.length > SPOTS_PER_FILE) {
      groups.push(current);
      current = [];
      currentSpots = 0;
    }
    current.push(walk);
    currentSpots += walk.spots.length;
  }
  if (current.length > 0) groups.push(current);

  groups.forEach((group, index) => {
    const name = `seed-spots-${String(index + 1).padStart(3, '0')}.sql`;
    const lines = header(name, [
      '-- seed.sql(works + walks)을 먼저 실행한 뒤 번호 순서대로 실행하세요. 여러 번 실행해도 안전합니다.',
    ]);
    lines.push('begin;', '');
    lines.push(...spotsSection(group));
    lines.push('commit;', '');
    writeFileSync(resolve(partsDir, name), lines.join('\n'), 'utf8');
    partCount += 1;
  });
}

const tierCount = new Map();
for (const walk of data.walks) {
  const tier = walk.data_tier ?? 'CURATED';
  tierCount.set(tier, (tierCount.get(tier) ?? 0) + 1);
}
const tierText = [...tierCount.entries()].map(([tier, count]) => `${tier} ${count}`).join(', ');

console.log(
  `seed.sql 생성 완료: works ${data.works.length}, walks ${data.walks.length} (${tierText}), spots ${allSpots.length} -> ${outputPath}`,
);
if (splitSpots) {
  console.log(
    `스팟이 ${SPOTS_PER_FILE}개를 넘어 ${partCount}개 파일로 나눴습니다: ${partsDir}\n` +
      'Supabase SQL Editor 에서 seed.sql -> seed-spots-001.sql -> 002 ... 순서로 실행하세요.',
  );
}
