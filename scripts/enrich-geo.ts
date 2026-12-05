/**
 * 비어 있는 좌표(lat/lng)와 소요시간(duration_min)을 카카오 로컬 REST API 로 채웁니다.
 *
 * 실행:
 *   npm run enrich:geo               # data/initial-walks.json 을 갱신
 *   npm run enrich:geo -- --dry-run  # 파일을 저장하지 않고 결과만 출력
 *   npm run enrich:geo -- --include-public  # 공공데이터(PUBLIC_DATA) 촬영지 모음의 스팟도 조회 (기본은 제외, 수천 곳이면 오래 걸림)
 *
 * 필요한 환경변수 (.env.local, NEXT_PUBLIC_ 접두사 없음 — 브라우저에 노출되면 안 되는 서버/CLI 전용 키):
 *   KAKAO_REST_API_KEY   카카오 디벨로퍼스 > 내 애플리케이션 > 앱 키 > "REST API 키"
 *                        (앱 설정에서 "카카오맵" 서비스가 활성화되어 있어야 합니다)
 *
 * 동작
 *   1. lat 또는 lng 가 null 인 스팟을 순서대로 조회합니다.
 *   2. 1차: 주소 검색(address.json) — address_ko 가 실제 주소(번호 포함)일 때만.
 *      2차: 키워드 검색(keyword.json) — name_ko 로 조회.
 *   3. 오입력을 막기 위한 안전장치 (좌표를 "지어내지 않기" 원칙):
 *        - 결과 주소가 코스 지역(region_ko 의 시·도·시군명)을 포함해야 합니다.
 *        - 키워드 검색은 결과 장소명이 스팟 이름과 겹쳐야 합니다.
 *        - 한국 범위(geo.ts)를 벗어나는 좌표는 버립니다.
 *      조건을 통과하지 못하면 좌표를 채우지 않고 실패 목록에 후보와 함께 출력합니다.
 *   4. 좌표가 2개 이상 채워진 코스 중 duration_min 이 null 인 코스에 예상 소요시간을 계산해 넣습니다.
 *      (직선거리 합계 x 우회계수 / 형식별 속도 + 스팟당 체류시간, 5분 단위 반올림)
 *      distance_km 는 직선거리라 실제 이동 거리가 아니므로 채우지 않습니다.
 *
 * 주의
 *   - 자동으로 채운 값은 "검증된 값"이 아닙니다. last_verified_at 은 건드리지 않으며,
 *     지도에서 핀 위치를 눈으로 확인한 뒤 data/VERIFY_CHECKLIST.md 절차로 확인일을 입력하세요.
 *   - 이미 값이 있는 lat/lng/duration_min 은 절대 덮어쓰지 않습니다.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { hasValidCoords } from '../src/lib/geo';
import { regionFromAddress } from './lib/kcisa-core';
import { LocalDataSchema, TODO_VERIFY, type CourseFormat, type LocalData } from '../src/lib/schema';

type Walk = LocalData['walks'][number];
type Spot = Walk['spots'][number];

/* ----------------------------- 설정 ----------------------------- */

const ADDRESS_URL = 'https://dapi.kakao.com/v2/local/search/address.json';
const KEYWORD_URL = 'https://dapi.kakao.com/v2/local/search/keyword.json';

/** 요청 사이 간격 (ms). 무료 쿼터 보호 + 429 방지 */
const REQUEST_DELAY_MS = 150;
const REQUEST_TIMEOUT_MS = 10_000;

/**
 * 소요시간 계산 기준 (직접 조정 가능).
 *  - speedKmh : 해당 형식의 평균 이동 속도
 *  - dwellMin : 스팟 1곳당 체류시간(분)
 * 직선거리는 실제 경로보다 짧으므로 DETOUR_FACTOR 를 곱해 보정합니다.
 */
const DETOUR_FACTOR = 1.3;
// 촬영지 모음(SPOT_COLLECTION)은 동선이 없어 소요시간을 계산하지 않으므로 규칙이 없습니다.
const DURATION_RULES: Record<Exclude<CourseFormat, 'SPOT_COLLECTION'>, { speedKmh: number; dwellMin: number }> = {
  WALK: { speedKmh: 4, dwellMin: 20 }, // 도보 이동 + 스팟당 체류 20분
  TRANSIT_MINI: { speedKmh: 15, dwellMin: 25 }, // 대중교통(+도보) 이동 + 스팟당 체류 25분
  DRIVE_DAY_TRIP: { speedKmh: 40, dwellMin: 40 }, // 차량 이동 + 스팟당 체류 40분
};

/* ----------------------------- 타입 ----------------------------- */

interface KakaoAddressDocument {
  address_name: string;
  x: string; // 경도(lng)
  y: string; // 위도(lat)
}

interface KakaoKeywordDocument {
  place_name: string;
  address_name: string;
  road_address_name: string;
  x: string; // 경도(lng)
  y: string; // 위도(lat)
}

interface KakaoResponse<T> {
  documents?: T[];
}

interface Coords {
  lat: number;
  lng: number;
}

interface GeocodeSuccess {
  coords: Coords;
  method: 'address' | 'keyword';
  /** 사람이 확인할 수 있게 출력하는 매칭 결과 설명 */
  matched: string;
}

interface GeocodeFailure {
  reason: string;
  /** 거절된 후보 (이름 / 주소) */
  rejected: string[];
}

class FatalApiError extends Error {}

/* ----------------------------- 유틸 ----------------------------- */

/** .env.local / .env 를 단순 파싱해서 process.env 에 채웁니다 (이미 있는 값은 덮어쓰지 않음). */
function loadEnvFiles(): void {
  for (const name of ['.env.local', '.env']) {
    const filePath = resolve(process.cwd(), name);
    if (!existsSync(filePath)) continue;
    const content = readFileSync(filePath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed === '' || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (process.env[key] === undefined || process.env[key] === '') {
        process.env[key] = value;
      }
    }
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((done) => setTimeout(done, ms));
}

/** 괄호 설명, " / 다른 출처..." 같은 메모를 제거한 순수 주소. 번호(숫자)가 없으면 주소로 보지 않고 null. */
function cleanAddress(raw: string | null): string | null {
  if (raw === null) return null;
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === TODO_VERIFY) return null;
  const head = trimmed.split(' / ')[0] ?? trimmed;
  const withoutParens = head.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  if (withoutParens === '' || withoutParens.includes(TODO_VERIFY)) return null;
  return /\d/.test(withoutParens) ? withoutParens : null;
}

/** 키워드 검색용 이름: 괄호 설명 제거 */
function cleanName(raw: string): string {
  return raw.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
}

/** 비교용 정규화: 공백/기호 제거 */
function normalize(value: string): string {
  return value.replace(/[\s·.,()\-_/]+/g, '').toLowerCase();
}

/** "전북 전주" -> ["전북", "전주"], "서울 구로·영등포" -> ["서울", "구로", "영등포"] */
function regionTokens(regionKo: string): string[] {
  // "전국 (제주·고창·광주)" 처럼 괄호 안에 여러 지역이 오면 괄호를 걷어내고, "전국"은 지역 조건이 아니므로 뺍니다.
  return regionKo
    .replace(/[()]/g, ' ')
    .split(/[\s·,/]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 && token !== '전국');
}

function inRegion(addressName: string, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  return tokens.some((token) => addressName.includes(token));
}

function toCoords(x: string, y: string): Coords | null {
  const lng = Number(x);
  const lat = Number(y);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return hasValidCoords({ lat, lng }) ? { lat, lng } : null;
}

/** 두 지점 사이의 직선(대원) 거리 km */
function haversineKm(a: Coords, b: Coords): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371.0088;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(h)));
}

/* ----------------------------- 카카오 API ----------------------------- */

async function kakaoGet<T>(url: string, params: Record<string, string>, apiKey: string): Promise<T[]> {
  const query = new URLSearchParams(params).toString();

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await fetch(`${url}?${query}`, {
      headers: { Authorization: `KakaoAK ${apiKey}` },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 429 && attempt === 0) {
      await sleep(1500);
      continue;
    }
    if (response.status === 401 || response.status === 403) {
      throw new FatalApiError(
        `카카오 API 인증 실패 (${response.status}). KAKAO_REST_API_KEY 가 "REST API 키"인지, 앱 설정에서 "카카오맵" 서비스가 활성화되어 있는지 확인하세요.`,
      );
    }
    if (!response.ok) {
      throw new Error(`카카오 API 오류 ${response.status}: ${await response.text()}`);
    }
    const json = (await response.json()) as KakaoResponse<T>;
    return json.documents ?? [];
  }
  throw new Error('카카오 API 요청이 제한(429)되어 재시도했지만 실패했습니다.');
}

async function geocodeSpot(
  spot: Spot,
  tokens: string[],
  apiKey: string,
): Promise<GeocodeSuccess | GeocodeFailure> {
  const rejected: string[] = [];

  // 1차: 주소 검색
  const address = cleanAddress(spot.address_ko);
  if (address !== null) {
    const documents = await kakaoGet<KakaoAddressDocument>(ADDRESS_URL, { query: address }, apiKey);
    await sleep(REQUEST_DELAY_MS);
    for (const doc of documents) {
      const coords = toCoords(doc.x, doc.y);
      if (coords && inRegion(doc.address_name, tokens)) {
        return { coords, method: 'address', matched: `주소 검색: ${doc.address_name}` };
      }
      rejected.push(`[주소] ${doc.address_name}`);
    }
  }

  // 2차: 키워드 검색 (이름이 겹치고 지역이 맞는 첫 후보만 채택)
  const name = cleanName(spot.name_ko);
  const documents = await kakaoGet<KakaoKeywordDocument>(KEYWORD_URL, { query: name, size: '5' }, apiKey);
  await sleep(REQUEST_DELAY_MS);

  const normalizedName = normalize(name);
  for (const doc of documents) {
    const normalizedPlace = normalize(doc.place_name);
    const nameMatches =
      normalizedPlace.length >= 2 &&
      (normalizedPlace.includes(normalizedName) || normalizedName.includes(normalizedPlace));
    const addressName = doc.road_address_name || doc.address_name;
    const coords = toCoords(doc.x, doc.y);

    if (coords && nameMatches && inRegion(`${doc.address_name} ${doc.road_address_name}`, tokens)) {
      return { coords, method: 'keyword', matched: `키워드 검색: ${doc.place_name} (${addressName})` };
    }
    rejected.push(`[키워드] ${doc.place_name} (${addressName})`);
  }

  const reason =
    address === null && documents.length === 0
      ? '주소가 없고 키워드 검색 결과도 없음'
      : documents.length === 0 && rejected.length === 0
        ? '검색 결과 없음'
        : '이름 또는 지역이 일치하는 후보가 없음';
  return { reason, rejected };
}

/* ----------------------------- 소요시간 ----------------------------- */

interface DurationEstimate {
  minutes: number;
  straightKm: number;
  spotsWithCoords: number;
}

/** 좌표가 있는 스팟들을 order_index 순으로 이은 직선거리 합 + 이동시간 + 스팟당 체류시간 */
function estimateDuration(walk: Walk): DurationEstimate | null {
  if (walk.course_format === 'SPOT_COLLECTION') return null;
  const ordered = [...walk.spots].sort((a, b) => a.order_index - b.order_index);
  const located = ordered.filter((spot) => hasValidCoords(spot));
  if (located.length < 2) return null;

  let straightKm = 0;
  for (let i = 1; i < located.length; i += 1) {
    straightKm += haversineKm(
      { lat: located[i - 1].lat as number, lng: located[i - 1].lng as number },
      { lat: located[i].lat as number, lng: located[i].lng as number },
    );
  }

  const rule = DURATION_RULES[walk.course_format];
  const travelMin = ((straightKm * DETOUR_FACTOR) / rule.speedKmh) * 60;
  const dwellMin = rule.dwellMin * walk.spots.length;
  const rounded = Math.max(5, Math.round((travelMin + dwellMin) / 5) * 5);

  return { minutes: rounded, straightKm, spotsWithCoords: located.length };
}

/* ----------------------------- main ----------------------------- */

async function main(): Promise<void> {
  loadEnvFiles();
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  // PUBLIC_DATA(공공데이터 기반 촬영지 모음)는 스팟이 수천 곳일 수 있어 기본에서는 제외합니다. --include-public 으로 포함.
  const includePublic = args.includes('--include-public');

  const apiKey = process.env.KAKAO_REST_API_KEY?.trim() ?? '';
  if (apiKey === '') {
    throw new Error(
      'KAKAO_REST_API_KEY 가 없습니다. .env.local 에 KAKAO_REST_API_KEY=... 를 추가하세요. (카카오 디벨로퍼스의 "REST API 키")',
    );
  }

  const filePath = resolve(process.cwd(), 'data/initial-walks.json');
  const rawText = readFileSync(filePath, 'utf8');
  const raw: unknown = JSON.parse(rawText);
  const parsed = LocalDataSchema.safeParse(raw);
  if (!parsed.success) {
    console.error('data/initial-walks.json 이 스키마 검증에 실패했습니다. 먼저 npm run validate:data 로 확인하세요.');
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exitCode = 1;
    return;
  }
  // 키 순서/서식을 유지하려고 파싱 결과가 아닌 원본 객체를 수정합니다.
  const data = raw as LocalData;

  console.log(`[enrich-geo] ${dryRun ? '(dry-run) ' : ''}좌표가 비어 있는 스팟을 조회합니다...\n`);

  const filled: string[] = [];
  const failed: string[] = [];
  let targetCount = 0;
  let skippedPublicSpots = 0;

  for (const walk of data.walks) {
    const isPublic = walk.data_tier === 'PUBLIC_DATA';
    if (isPublic && !includePublic) {
      skippedPublicSpots += walk.spots.filter((spot) => spot.lat === null || spot.lng === null).length;
      continue;
    }
    const walkTokens = regionTokens(walk.region_ko);
    for (const spot of walk.spots) {
      if (spot.lat !== null && spot.lng !== null) continue;
      targetCount += 1;
      // 공공데이터 모음은 코스가 여러 지역에 걸칠 수 있으므로, 스팟 자신의 주소에서 시·도를 읽어 지역 검사에 씁니다.
      // (시·도를 알 수 없으면 지역 검사를 하지 않고 이름 일치로만 판단)
      const spotRegion = isPublic ? regionFromAddress(spot.address_ko) : null;
      const tokens = isPublic ? (spotRegion ? [spotRegion.ko] : []) : walkTokens;
      const label = `${walk.slug} #${spot.order_index} ${spot.name_ko}`;

      const result = await geocodeSpot(spot, tokens, apiKey);
      if ('coords' in result) {
        spot.lat = result.coords.lat;
        spot.lng = result.coords.lng;
        filled.push(`${label} -> ${result.coords.lat}, ${result.coords.lng}  [${result.matched}]`);
      } else {
        const candidates = result.rejected.length > 0 ? ` / 거절된 후보: ${result.rejected.join(' | ')}` : '';
        failed.push(`${label}: ${result.reason}${candidates}`);
      }
    }
  }

  // 소요시간 (duration_min 이 null 인 코스만)
  const durationLines: string[] = [];
  const durationSkipped: string[] = [];
  for (const walk of data.walks) {
    if (walk.duration_min !== null) continue;
    if (walk.course_format === 'SPOT_COLLECTION') continue; // 동선이 없는 모음은 소요시간을 계산하지 않음
    const estimate = estimateDuration(walk);
    if (estimate === null) {
      durationSkipped.push(`${walk.slug}: 좌표가 있는 스팟이 2곳 미만`);
      continue;
    }
    walk.duration_min = estimate.minutes;
    const partial =
      estimate.spotsWithCoords < walk.spots.length
        ? ` (좌표 있는 ${estimate.spotsWithCoords}/${walk.spots.length}곳 기준, 실제보다 짧을 수 있음)`
        : '';
    durationLines.push(
      `${walk.slug} [${walk.course_format}] 직선거리 ${estimate.straightKm.toFixed(2)}km -> ${estimate.minutes}분${partial}`,
    );
  }

  /* ---- 결과 출력 ---- */
  console.log(`좌표 조회 대상 ${targetCount}곳 / 성공 ${filled.length} / 실패 ${failed.length}`);
  if (skippedPublicSpots > 0) {
    console.log(`공공데이터(PUBLIC_DATA) 코스의 좌표 없는 스팟 ${skippedPublicSpots}곳은 건너뛰었습니다 (포함하려면 --include-public).`);
  }
  if (filled.length > 0) {
    console.log('\n[채운 좌표] 지도에서 핀 위치를 꼭 눈으로 확인하세요:');
    filled.forEach((line) => console.log(`  + ${line}`));
  }
  if (failed.length > 0) {
    console.log('\n[좌표를 못 찾은 스팟] (null 로 남겨 둠 - 수동 확인 필요):');
    failed.forEach((line) => console.log(`  - ${line}`));
  }
  if (durationLines.length > 0) {
    console.log('\n[계산한 예상 소요시간] (직선거리 기반 추정치 - 현장 검증 전):');
    durationLines.forEach((line) => console.log(`  + ${line}`));
  }
  if (durationSkipped.length > 0) {
    console.log('\n[소요시간을 계산하지 못한 코스]:');
    durationSkipped.forEach((line) => console.log(`  - ${line}`));
  }

  const changed = filled.length > 0 || durationLines.length > 0;
  if (!changed) {
    console.log('\n변경할 내용이 없어 파일을 저장하지 않았습니다.');
    return;
  }
  if (dryRun) {
    console.log('\n--dry-run 이라 data/initial-walks.json 을 저장하지 않았습니다.');
    return;
  }

  // 저장 전에 결과가 스키마를 여전히 만족하는지 확인
  const check = LocalDataSchema.safeParse(data);
  if (!check.success) {
    console.error('\n갱신된 데이터가 스키마 검증에 실패해 저장하지 않았습니다:');
    for (const issue of check.error.issues) {
      console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exitCode = 1;
    return;
  }

  writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  console.log('\n저장 완료: data/initial-walks.json');
  console.log('다음 단계:');
  console.log('  1) npm run validate:data   # 스키마/무결성 확인');
  console.log('  2) npm run generate:seed   # supabase/seed.sql 동기화');
  console.log('  3) supabase/seed.sql 을 SQL Editor 에 다시 붙여넣어 Run');
  console.log('  * 자동으로 채운 좌표·소요시간은 검증된 값이 아닙니다 (last_verified_at 은 그대로 null).');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
