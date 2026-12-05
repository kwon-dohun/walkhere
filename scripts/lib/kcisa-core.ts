/**
 * 한국문화정보원 "미디어 콘텐츠 영상 촬영지" CSV 를 WalkHere 데이터로 바꾸는 순수 로직 (파일/네트워크 접근 없음).
 * scripts/import-kcisa.ts 가 이 모듈을 불러 씁니다.
 *
 * 컬럼 이름은 공공데이터마다 조금씩 다르므로 "별칭 목록"으로 찾습니다.
 * 자동으로 못 찾으면 --map 옵션으로 직접 지정할 수 있습니다. (예: --map title=작품명,place=촬영지명,genre=장르)
 *
 * 원칙: CSV 에 없는 정보는 만들지 않습니다.
 *  - 장면 설명·사진 팁은 "TODO_VERIFY", 영업·휴무·입장료·확인일은 null, 좌표는 CSV 값이 한국 범위 안일 때만 사용
 *  - 모든 스팟은 scene_verified=false, access_status=UNKNOWN (현장 미검수)
 */
import { hasValidCoords } from '../../src/lib/geo';
import { TODO_VERIFY, type LocalData } from '../../src/lib/schema';
import { normalizeKey, shortHash, uuidV5 } from './ids';

type Work = LocalData['works'][number];
type Walk = LocalData['walks'][number];
type Spot = Walk['spots'][number];

export type MediaType = 'drama' | 'movie';

/* ----------------------------- 컬럼 찾기 ----------------------------- */

export type ColumnKey =
  | 'title'
  | 'place'
  | 'genre'
  | 'roadAddress'
  | 'lotAddress'
  | 'lat'
  | 'lng'
  | 'year'
  | 'titleEn'
  | 'placeEn';

/** 헤더 별칭 (비교는 normalizeKey 로 공백·기호·대소문자를 무시) */
const COLUMN_ALIASES: Record<ColumnKey, string[]> = {
  title: ['작품명', '콘텐츠명', '컨텐츠명', '영상물명', '영상제목', '제목', '프로그램명', '작품제목', '촬영작품명', '작품', 'title'],
  place: ['촬영지명', '촬영장소명', '촬영장소', '장소명', '촬영지', '로케이션명', '촬영지명칭', '장소', 'place', 'name'],
  genre: ['장르', '분류', '콘텐츠유형', '컨텐츠유형', '영상유형', '매체', '구분', '카테고리', '콘텐츠분류', '대분류', 'genre', 'category', 'type'],
  roadAddress: ['소재지도로명주소', '도로명주소', '도로명', 'roadaddress', 'road_address'],
  lotAddress: ['소재지지번주소', '지번주소', '소재지주소', '주소', '소재지', '주소1', 'address', 'location'],
  lat: ['위도', '촬영지위도', 'lat', 'latitude', 'y', 'y좌표', '좌표y'],
  lng: ['경도', '촬영지경도', 'lng', 'lon', 'long', 'longitude', 'x', 'x좌표', '좌표x'],
  year: ['제작년도', '제작연도', '개봉년도', '개봉연도', '방영년도', '방영연도', '방송년도', '제작일', '개봉일', '방영일', '방송일', '년도', '연도', 'year'],
  titleEn: ['작품명영문', '영문작품명', '작품영문명', '영문제목', '영문명', 'title_en', 'titleen'],
  placeEn: ['촬영지명영문', '영문촬영지명', '촬영장소영문명', '영문장소명', 'place_en', 'placeen'],
};

export const COLUMN_LABELS: Record<ColumnKey, string> = {
  title: '작품명',
  place: '촬영지명',
  genre: '장르(드라마/영화 구분)',
  roadAddress: '도로명주소',
  lotAddress: '지번주소',
  lat: '위도',
  lng: '경도',
  year: '제작/방영 연도',
  titleEn: '작품명(영문)',
  placeEn: '촬영지명(영문)',
};

export type ColumnMap = Record<ColumnKey, number | null>;

export interface ColumnResolution {
  columns: ColumnMap;
  /** 사람이 읽는 문제 목록. 비어 있지 않으면 진행할 수 없습니다 */
  problems: string[];
}

/** --map 옵션 파서: "title=작품명,place=촬영지명" -> { title: '작품명', place: '촬영지명' } */
export function parseColumnOverrides(text: string): { overrides: Partial<Record<ColumnKey, string>>; errors: string[] } {
  const overrides: Partial<Record<ColumnKey, string>> = {};
  const errors: string[] = [];
  const validKeys = Object.keys(COLUMN_ALIASES) as ColumnKey[];
  for (const part of text.split(',')) {
    const trimmed = part.trim();
    if (trimmed === '') continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) {
      errors.push(`--map 형식이 올바르지 않습니다: "${trimmed}" (예: title=작품명)`);
      continue;
    }
    const key = trimmed.slice(0, eq).trim() as ColumnKey;
    const header = trimmed.slice(eq + 1).trim();
    if (!validKeys.includes(key)) {
      errors.push(`--map 에서 알 수 없는 항목 "${key}" (사용 가능: ${validKeys.join(', ')})`);
      continue;
    }
    overrides[key] = header;
  }
  return { overrides, errors };
}

export function resolveColumns(
  headers: string[],
  overrides: Partial<Record<ColumnKey, string>>,
  options: { forceMedia: MediaType | null },
): ColumnResolution {
  const normalized = headers.map((header) => normalizeKey(header));
  const problems: string[] = [];
  const columns = {} as ColumnMap;

  for (const key of Object.keys(COLUMN_ALIASES) as ColumnKey[]) {
    const override = overrides[key];
    if (override !== undefined) {
      const index = normalized.indexOf(normalizeKey(override));
      if (index < 0) problems.push(`--map ${key}=${override}: CSV 헤더에 "${override}" 컬럼이 없습니다`);
      columns[key] = index < 0 ? null : index;
      continue;
    }
    let found: number | null = null;
    for (const alias of COLUMN_ALIASES[key]) {
      const index = normalized.indexOf(normalizeKey(alias));
      if (index >= 0) {
        found = index;
        break;
      }
    }
    columns[key] = found;
  }

  // 한 컬럼이 두 역할로 잡히는 것을 막습니다 (예: "주소" 가 도로명/지번 둘 다로 잡히는 경우)
  if (columns.roadAddress !== null && columns.roadAddress === columns.lotAddress) columns.lotAddress = null;

  if (columns.title === null) problems.push('작품명 컬럼을 찾지 못했습니다');
  if (columns.place === null) problems.push('촬영지명 컬럼을 찾지 못했습니다');
  if (columns.genre === null && options.forceMedia === null) {
    problems.push('장르(드라마/영화 구분) 컬럼을 찾지 못했습니다. 모두 같은 매체라면 --media drama 또는 --media movie 를 붙이세요');
  }
  if (columns.roadAddress === null && columns.lotAddress === null) {
    problems.push('주소 컬럼(도로명주소/지번주소)을 찾지 못했습니다');
  }
  return { columns, problems };
}

/* ----------------------------- 행 읽기 ----------------------------- */

export interface CsvRecord {
  title: string;
  titleEn: string | null;
  place: string;
  placeEn: string | null;
  media: MediaType;
  address: string | null;
  lat: number | null;
  lng: number | null;
  year: number | null;
}

export interface ImportStats {
  totalRows: number;
  /** 장르 값별 행 수 (사용자가 분류가 맞는지 확인하는 용도) */
  genreCounts: Map<string, number>;
  keptRows: number;
  excludedByGenre: number;
  missingTitleOrPlace: number;
  duplicatePlaces: number;
  /** 좌표가 한 쪽만 있거나 한국 범위를 벗어나 버린 행 수 */
  invalidCoords: number;
  spotsWithCoords: number;
  spotCount: number;
  droppedSmallGroups: number;
}

/** 장르 문자열 -> 드라마/영화. 둘 다 아니면 null (예능, 다큐, 광고, 뮤직비디오 등은 제외) */
export function classifyMedia(genre: string): MediaType | null {
  const text = genre.normalize('NFKC');
  const lower = text.trim().toLowerCase();
  if (text.includes('드라마') || lower === 'drama') return 'drama';
  if (text.includes('영화') || lower === 'movie') return 'movie';
  return null;
}

function cell(row: string[], index: number | null): string {
  if (index === null) return '';
  return (row[index] ?? '').trim();
}

function parseNumber(text: string): number | null {
  if (text === '') return null;
  const value = Number(text.replace(/,/g, ''));
  return Number.isFinite(value) ? value : null;
}

function parseYear(text: string): number | null {
  const match = text.match(/(?:19|20)\d{2}/);
  if (!match) return null;
  const year = Number(match[0]);
  return year >= 1900 && year <= 2100 ? year : null;
}

export function extractRecords(
  rows: string[][],
  columns: ColumnMap,
  options: { forceMedia: MediaType | null },
): { records: CsvRecord[]; stats: ImportStats } {
  const stats: ImportStats = {
    totalRows: 0,
    genreCounts: new Map(),
    keptRows: 0,
    excludedByGenre: 0,
    missingTitleOrPlace: 0,
    duplicatePlaces: 0,
    invalidCoords: 0,
    spotsWithCoords: 0,
    spotCount: 0,
    droppedSmallGroups: 0,
  };
  const records: CsvRecord[] = [];

  for (const row of rows.slice(1)) {
    stats.totalRows += 1;

    const genre = cell(row, columns.genre);
    if (columns.genre !== null) {
      const label = genre === '' ? '(비어 있음)' : genre;
      stats.genreCounts.set(label, (stats.genreCounts.get(label) ?? 0) + 1);
    }
    const media = columns.genre !== null ? classifyMedia(genre) : options.forceMedia;
    if (media === null) {
      stats.excludedByGenre += 1;
      continue;
    }

    const title = cell(row, columns.title);
    const place = cell(row, columns.place);
    if (title === '' || place === '') {
      stats.missingTitleOrPlace += 1;
      continue;
    }

    const roadAddress = cell(row, columns.roadAddress);
    const lotAddress = cell(row, columns.lotAddress);
    const address = roadAddress !== '' ? roadAddress : lotAddress !== '' ? lotAddress : null;

    // 좌표: 둘 다 있고 한국 범위 안일 때만 씁니다. 그 밖에는 추측하지 않고 null (나중에 npm run enrich:geo 로 채울 수 있음)
    let lat = parseNumber(cell(row, columns.lat));
    let lng = parseNumber(cell(row, columns.lng));
    if (lat !== null || lng !== null) {
      if (lat === null || lng === null || !hasValidCoords({ lat, lng })) {
        stats.invalidCoords += 1;
        lat = null;
        lng = null;
      }
    }

    records.push({
      title,
      titleEn: cell(row, columns.titleEn) || null,
      place,
      placeEn: cell(row, columns.placeEn) || null,
      media,
      address,
      lat,
      lng,
      year: parseYear(cell(row, columns.year)),
    });
    stats.keptRows += 1;
  }

  return { records, stats };
}

/* ----------------------------- 지역 ----------------------------- */

interface Sido {
  key: string;
  ko: string;
  en: string;
  prefixes: string[];
}

const SIDO: Sido[] = [
  { key: 'seoul', ko: '서울', en: 'Seoul', prefixes: ['서울'] },
  { key: 'busan', ko: '부산', en: 'Busan', prefixes: ['부산'] },
  { key: 'daegu', ko: '대구', en: 'Daegu', prefixes: ['대구'] },
  { key: 'incheon', ko: '인천', en: 'Incheon', prefixes: ['인천'] },
  { key: 'gwangju', ko: '광주', en: 'Gwangju', prefixes: ['광주'] },
  { key: 'daejeon', ko: '대전', en: 'Daejeon', prefixes: ['대전'] },
  { key: 'ulsan', ko: '울산', en: 'Ulsan', prefixes: ['울산'] },
  { key: 'sejong', ko: '세종', en: 'Sejong', prefixes: ['세종'] },
  { key: 'gyeonggi', ko: '경기', en: 'Gyeonggi', prefixes: ['경기'] },
  { key: 'gangwon', ko: '강원', en: 'Gangwon', prefixes: ['강원'] },
  { key: 'chungbuk', ko: '충북', en: 'Chungbuk', prefixes: ['충청북', '충북'] },
  { key: 'chungnam', ko: '충남', en: 'Chungnam', prefixes: ['충청남', '충남'] },
  { key: 'jeonbuk', ko: '전북', en: 'Jeonbuk', prefixes: ['전라북', '전북'] },
  { key: 'jeonnam', ko: '전남', en: 'Jeonnam', prefixes: ['전라남', '전남'] },
  { key: 'gyeongbuk', ko: '경북', en: 'Gyeongbuk', prefixes: ['경상북', '경북'] },
  { key: 'gyeongnam', ko: '경남', en: 'Gyeongnam', prefixes: ['경상남', '경남'] },
  { key: 'jeju', ko: '제주', en: 'Jeju', prefixes: ['제주'] },
];

export interface RegionInfo {
  key: string;
  ko: string;
  en: string;
}

/** 주소의 첫 단어로 시·도를 찾습니다. 못 찾으면 null */
export function regionFromAddress(address: string | null): RegionInfo | null {
  if (address === null) return null;
  const text = address.trim();
  for (const sido of SIDO) {
    if (sido.prefixes.some((prefix) => text.startsWith(prefix))) return { key: sido.key, ko: sido.ko, en: sido.en };
  }
  return null;
}

/**
 * 코스의 대표 지역. 주소를 인식한 스팟의 60% 이상이 한 시·도이면 그 시·도, 아니면 "전국".
 * 주소를 하나도 인식하지 못하면 "미확인". (칩 라벨은 region_ko 의 두 번째 단어 또는 첫 단어를 씁니다)
 */
export function pickRegion(addresses: Array<string | null>): RegionInfo {
  const counts = new Map<string, { info: RegionInfo; count: number }>();
  let recognized = 0;
  for (const address of addresses) {
    const info = regionFromAddress(address);
    if (info === null) continue;
    recognized += 1;
    const entry = counts.get(info.key);
    if (entry) entry.count += 1;
    else counts.set(info.key, { info, count: 1 });
  }
  if (recognized === 0) return { key: 'unknown', ko: '미확인', en: 'Unknown' };

  let top: { info: RegionInfo; count: number } | null = null;
  for (const entry of counts.values()) {
    if (top === null || entry.count > top.count) top = entry;
  }
  if (top !== null && top.count / recognized >= 0.6) return top.info;
  return { key: 'nationwide', ko: '전국', en: 'Nationwide' };
}

/* ----------------------------- 코스 만들기 ----------------------------- */

export interface BuildOptions {
  /** 스팟의 source_urls 에 넣을 출처 URL (http/https). 없으면 빈 배열 */
  sourceUrl: string | null;
  /** 스팟이 이 수보다 적은 작품은 코스로 만들지 않음 */
  minSpots: number;
}

interface PlaceEntry {
  place: string;
  placeEn: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  placeKey: string;
}

interface WorkGroup {
  key: string;
  title: string;
  titleEn: string | null;
  media: MediaType;
  year: number | null;
  places: Map<string, PlaceEntry>;
}

function compareKo(a: string, b: string): number {
  return a.localeCompare(b, 'ko');
}

export function buildImportData(
  records: CsvRecord[],
  stats: ImportStats,
  options: BuildOptions,
): { data: LocalData; sourceUrlIgnored: boolean } {
  const groups = new Map<string, WorkGroup>();

  for (const record of records) {
    const key = `${normalizeKey(record.title)}|${record.media}`;
    let group = groups.get(key);
    if (!group) {
      group = { key, title: record.title, titleEn: record.titleEn, media: record.media, year: record.year, places: new Map() };
      groups.set(key, group);
    }
    if (group.titleEn === null && record.titleEn !== null) group.titleEn = record.titleEn;
    if (group.year === null && record.year !== null) group.year = record.year;

    // 같은 작품 안에서 같은 이름 + 같은 주소는 한 곳으로 합칩니다.
    const placeKey = `${normalizeKey(record.place)}|${normalizeKey(record.address ?? '')}`;
    const existing = group.places.get(placeKey);
    if (existing) {
      stats.duplicatePlaces += 1;
      if (existing.lat === null && record.lat !== null && record.lng !== null) {
        existing.lat = record.lat;
        existing.lng = record.lng;
      }
      if (existing.placeEn === null && record.placeEn !== null) existing.placeEn = record.placeEn;
      continue;
    }
    group.places.set(placeKey, {
      place: record.place,
      placeEn: record.placeEn,
      address: record.address,
      lat: record.lat,
      lng: record.lng,
      placeKey,
    });
  }

  let sourceUrl: string | null = null;
  let sourceUrlIgnored = false;
  if (options.sourceUrl !== null) {
    try {
      const parsed = new URL(options.sourceUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') sourceUrl = parsed.toString();
      else sourceUrlIgnored = true;
    } catch {
      sourceUrlIgnored = true;
    }
  }

  const works: Work[] = [];
  const walks: Walk[] = [];

  // 입력 행 순서와 상관없이 같은 결과가 나오도록 작품명 순으로 처리합니다.
  const sortedGroups = [...groups.values()].sort((a, b) => compareKo(a.title, b.title) || compareKo(a.key, b.key));

  for (const group of sortedGroups) {
    if (group.places.size < options.minSpots) {
      stats.droppedSmallGroups += 1;
      continue;
    }

    const hash = shortHash(`kcisa:${group.key}`);
    const workId = uuidV5(`kcisa:work:${group.key}`);
    const walkId = uuidV5(`kcisa:walk:${group.key}`);

    const places = [...group.places.values()].sort((a, b) => {
      // 주소가 없는 곳은 맨 뒤, 나머지는 주소 -> 이름 순 (같은 지역끼리 모이고 재실행해도 순서가 같음)
      if (a.address === null && b.address !== null) return 1;
      if (a.address !== null && b.address === null) return -1;
      return compareKo(a.address ?? '', b.address ?? '') || compareKo(a.place, b.place);
    });

    const region = pickRegion(places.map((p) => p.address));
    const titleEn = group.titleEn ?? group.title;
    const count = places.length;

    const spots: Spot[] = places.map((p, index) => {
      const hasCoords = p.lat !== null && p.lng !== null;
      if (hasCoords) stats.spotsWithCoords += 1;
      return {
        id: uuidV5(`kcisa:spot:${group.key}:${p.placeKey}`),
        walk_id: walkId,
        order_index: index + 1,
        name_ko: p.place,
        name_en: p.placeEn ?? p.place,
        name_ja: null,
        name_zh_tw: null,
        address_ko: p.address,
        address_en: null,
        lat: p.lat,
        lng: p.lng,
        spot_type: 'FILMING',
        site_status: null,
        last_verified_at: null,
        scene_ko: TODO_VERIFY,
        scene_en: TODO_VERIFY,
        scene_ja: null,
        scene_zh_tw: null,
        scene_verified: false,
        photo_tip_ko: TODO_VERIFY,
        photo_tip_en: TODO_VERIFY,
        photo_tip_ja: null,
        photo_tip_zh_tw: null,
        hours_info: null,
        admission_fee: null,
        closed_days: null,
        source_urls: sourceUrl === null ? [] : [sourceUrl],
        access_status: 'UNKNOWN',
      };
    });
    stats.spotCount += spots.length;

    works.push({
      id: workId,
      slug: `kcisa-${hash}`,
      title_ko: group.title,
      title_en: titleEn,
      title_ja: null,
      title_zh_tw: null,
      media_type: group.media,
      release_year: group.year,
      description_ko: null,
      description_en: null,
      theme_color: null,
    });

    walks.push({
      id: walkId,
      slug: `kcisa-${hash}-spots`,
      work_id: workId,
      title_ko: `${group.title} 촬영지 모음`,
      title_en: `${titleEn} Filming Locations`,
      title_ja: null,
      title_zh_tw: null,
      summary_ko: `공공데이터에 등록된 '${group.title}' 촬영지 ${count}곳을 모았습니다. 현장 검수 전이므로 위치와 운영 여부는 방문 전에 확인해 주세요.`,
      summary_en: `${count} filming locations of '${titleEn}' collected from public data. They have not been checked on site, so please confirm locations and opening status before you visit.`,
      summary_ja: null,
      summary_zh_tw: null,
      region_key: region.key,
      region_ko: region.ko,
      region_en: region.en,
      region_ja: null,
      region_zh_tw: null,
      duration_min: null,
      distance_km: null,
      difficulty: null,
      transport_note_ko: null,
      transport_note_en: null,
      course_format: 'SPOT_COLLECTION',
      data_tier: 'PUBLIC_DATA',
      is_trending: false,
      is_published: true,
      spots,
    });
  }

  return { data: { works, walks }, sourceUrlIgnored };
}
