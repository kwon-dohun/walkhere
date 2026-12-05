/**
 * 월 1회 폐업·영업상태 감시 배치.
 *
 * data/initial-walks.json 의 스팟을 카카오 로컬 키워드 검색 API 로 다시 조회해서,
 *   - 검색 결과가 하나도 없거나 (폐업·이전 의심)
 *   - 검색된 가장 비슷한 장소의 이름이 저장된 이름과 크게 다른 (상호 변경·다른 업종 의심)
 * 스팟만 골라 Markdown 리포트(monitor-report.md)로 정리합니다. 이 도구는 **데이터를 고치지 않습니다**.
 * 의심 스팟은 사람이 현장 상태를 확인한 뒤 data/initial-walks.json 을 수정하세요.
 *
 * 실행:
 *   npm run monitor:spots                  # 공개(is_published) 코스의 스팟만 점검
 *   npm run monitor:spots -- --all         # 비공개 초안 코스도 점검
 *   npm run monitor:spots -- --include-public  # 공공데이터(PUBLIC_DATA) 촬영지 모음도 점검 (기본은 제외: 수천 곳이라 카카오 호출이 많음)
 *   npm run monitor:spots -- --out my.md   # 리포트 경로 지정 (기본 monitor-report.md)
 *   npm run monitor:spots -- --no-webhook  # 웹훅 알림을 보내지 않음
 *
 * 환경변수 (.env.local 또는 GitHub Actions Secrets — NEXT_PUBLIC_ 접두사 금지)
 *   KAKAO_REST_API_KEY   필수. 카카오 디벨로퍼스 > 앱 키 > "REST API 키" (앱에서 "카카오맵" 활성화 필요)
 *   MONITOR_WEBHOOK_URL  선택. Discord 또는 Slack Incoming Webhook URL (https). 있으면 의심 스팟을 알려 줍니다.
 *
 * 종료 코드: 0 = 점검 완료(의심 스팟이 있어도 0), 2 = 실행 불가(키 없음/키 오류/전부 실패)
 * GitHub Actions 에서는 GITHUB_OUTPUT 으로 suspicious_count / error_count 를 내보냅니다.
 *
 * 한계: 카카오 장소 DB 에 원래 등록되지 않는 곳(자연 지형, 사유지, 드라마 세트 등)은 항상 "의심"으로 잡힙니다.
 *       "의심 = 반드시 폐업"이 아니라 "사람이 한 번 확인해 볼 후보"라는 뜻입니다.
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getKstDateString } from '../src/lib/closed-days';
import { distanceKm, getValidCoords } from '../src/lib/geo';
import { LocalDataSchema, type LocalData } from '../src/lib/schema';

type Walk = LocalData['walks'][number];
type Spot = Walk['spots'][number];

/* ----------------------------- 설정 ----------------------------- */

const KEYWORD_URL = 'https://dapi.kakao.com/v2/local/search/keyword.json';
const REQUEST_DELAY_MS = 200;
const REQUEST_TIMEOUT_MS = 10_000;
const RETRY_DELAY_MS = 1500;
/** 저장된 좌표 주변만 먼저 찾을 때의 반경(m). 카카오 API 최대 20,000 */
const NEARBY_RADIUS_M = 3000;
/** 이 유사도 이상이면 "같은 장소"로 봅니다 */
const MATCH_THRESHOLD = 0.6;
const WEBHOOK_MAX_CHARS = 1800;
const WEBHOOK_MAX_LINES = 12;

/* ----------------------------- 타입 ----------------------------- */

interface KakaoKeywordDocument {
  place_name: string;
  address_name: string;
  road_address_name: string;
  place_url: string;
  category_name: string;
  x: string; // 경도
  y: string; // 위도
}

type Verdict = 'OK' | 'NOT_FOUND' | 'NAME_MISMATCH' | 'ERROR';

interface Best {
  name: string;
  address: string;
  url: string;
  category: string;
}

interface CheckResult {
  walk: Walk;
  spot: Spot;
  query: string;
  verdict: Verdict;
  score: number;
  best: Best | null;
  errorMessage: string | null;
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
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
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

interface CliOptions {
  includeDrafts: boolean;
  /** 공공데이터 기반(PUBLIC_DATA) 촬영지 모음도 점검할지. 기본 false */
  includePublic: boolean;
  outPath: string;
  sendWebhook: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { includeDrafts: false, includePublic: false, outPath: 'monitor-report.md', sendWebhook: true };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--all') options.includeDrafts = true;
    else if (arg === '--include-public') options.includePublic = true;
    else if (arg === '--no-webhook') options.sendWebhook = false;
    else if (arg === '--out' && argv[i + 1]) {
      options.outPath = argv[i + 1];
      i += 1;
    }
  }
  return options;
}

/** "한벽터널 (한벽당 일대)" -> "한벽터널" : 괄호 설명을 빼고 검색어로 씁니다. */
function cleanSearchName(name: string): string {
  const cleaned = name.replace(/\s*[(（][^)）]*[)）]/g, '').replace(/\s+/g, ' ').trim();
  return cleaned === '' ? name.trim() : cleaned;
}

/** 비교용 정규화: 공백·기호 제거, 소문자 */
function normalizeName(value: string): string {
  return value.replace(/[\s\-_·・.,()（）[\]{}'"`~!@#$%^&*+=|\\/<>?:;]/g, '').toLowerCase();
}

function bigrams(value: string): string[] {
  if (value.length < 2) return [value];
  const result: string[] = [];
  for (let i = 0; i < value.length - 1; i += 1) result.push(value.slice(i, i + 2));
  return result;
}

/** 이름 유사도 0~1. 같으면 1, 한쪽이 다른 쪽을 포함하면 0.9, 아니면 문자 2-gram Dice 계수 */
function nameSimilarity(a: string, b: string): number {
  const x = normalizeName(a);
  const y = normalizeName(b);
  if (x === '' || y === '') return 0;
  if (x === y) return 1;
  const [shorter, longer] = x.length <= y.length ? [x, y] : [y, x];
  if (shorter.length >= 2 && longer.includes(shorter)) return 0.9;

  const xs = bigrams(x);
  const ys = bigrams(y);
  const pool = new Map<string, number>();
  for (const gram of ys) pool.set(gram, (pool.get(gram) ?? 0) + 1);
  let overlap = 0;
  for (const gram of xs) {
    const left = pool.get(gram) ?? 0;
    if (left > 0) {
      overlap += 1;
      pool.set(gram, left - 1);
    }
  }
  return (2 * overlap) / (xs.length + ys.length);
}

/** 코스 지역 문자열("전북 전주")의 마지막 토큰("전주") */
function regionShort(walk: Walk): string {
  const tokens = walk.region_ko.trim().split(/\s+/);
  const last = tokens[tokens.length - 1] ?? '';
  // "전국 (제주·고창·광주)" 같은 여러 지역 표기는 검색어 앞에 붙이면 실존하는 장소도 못 찾으므로 접두어를 쓰지 않습니다.
  return last.startsWith('(') || last === '전국' ? '' : last;
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

/* ----------------------------- 카카오 API ----------------------------- */

async function searchKeyword(
  apiKey: string,
  params: Record<string, string>,
  attempt = 1,
): Promise<KakaoKeywordDocument[]> {
  const url = new URL(KEYWORD_URL);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: { Authorization: `KakaoAK ${apiKey}` },
      signal: controller.signal,
    });

    if (response.status === 401 || response.status === 403) {
      // 키가 틀렸거나 "카카오맵" 서비스가 꺼져 있음: 계속해도 전부 실패하므로 즉시 중단합니다.
      throw new FatalApiError(
        `카카오 API 인증 실패 (HTTP ${response.status}). KAKAO_REST_API_KEY 가 REST API 키인지, 앱에서 "카카오맵" 서비스가 켜져 있는지 확인하세요.`,
      );
    }
    if ((response.status === 429 || response.status >= 500) && attempt < 2) {
      await sleep(RETRY_DELAY_MS);
      return searchKeyword(apiKey, params, attempt + 1);
    }
    if (!response.ok) throw new Error(`카카오 API 응답 오류 (HTTP ${response.status})`);

    const body = (await response.json()) as { documents?: KakaoKeywordDocument[] };
    return Array.isArray(body.documents) ? body.documents : [];
  } catch (error) {
    if (error instanceof FatalApiError) throw error;
    if (attempt < 2) {
      await sleep(RETRY_DELAY_MS);
      return searchKeyword(apiKey, params, attempt + 1);
    }
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`카카오 API 호출 실패: ${reason}`);
  } finally {
    clearTimeout(timer);
  }
}

/** 문서들 중 스팟 이름과 가장 비슷한 것 (동점이면 저장된 좌표에 더 가까운 것) */
function pickBest(
  docs: KakaoKeywordDocument[],
  spotName: string,
  origin: { lat: number; lng: number } | null,
): { doc: KakaoKeywordDocument; score: number } | null {
  let best: { doc: KakaoKeywordDocument; score: number; dist: number } | null = null;
  for (const doc of docs) {
    const score = nameSimilarity(spotName, doc.place_name);
    const lat = Number(doc.y);
    const lng = Number(doc.x);
    const dist = origin && Number.isFinite(lat) && Number.isFinite(lng) ? distanceKm(origin, { lat, lng }) : 0;
    if (!best || score > best.score + 1e-9 || (Math.abs(score - best.score) < 1e-9 && dist < best.dist)) {
      best = { doc, score, dist };
    }
  }
  return best ? { doc: best.doc, score: best.score } : null;
}

function toBest(doc: KakaoKeywordDocument): Best {
  return {
    name: doc.place_name,
    address: doc.road_address_name || doc.address_name,
    url: doc.place_url,
    category: doc.category_name,
  };
}

async function checkSpot(apiKey: string, walk: Walk, spot: Spot): Promise<CheckResult> {
  const name = cleanSearchName(spot.name_ko);
  const coords = getValidCoords(spot);
  let query = name;

  try {
    const collected: KakaoKeywordDocument[] = [];

    // 1차: 저장된 좌표가 있으면 그 주변에서만 찾습니다 (다른 지역의 동명 장소에 속지 않기 위해).
    if (coords) {
      const nearby = await searchKeyword(apiKey, {
        query: name,
        x: String(coords.lng),
        y: String(coords.lat),
        radius: String(NEARBY_RADIUS_M),
        size: '10',
      });
      collected.push(...nearby);
      await sleep(REQUEST_DELAY_MS);
    }

    let best = pickBest(collected, name, coords);

    // 2차: 가까운 곳에서 못 찾았으면 지역명을 붙여 전국에서 찾습니다.
    if (!best || best.score < MATCH_THRESHOLD) {
      query = `${regionShort(walk)} ${name}`.trim();
      const wide = await searchKeyword(apiKey, { query, size: '10' });
      collected.push(...wide);
      await sleep(REQUEST_DELAY_MS);
      best = pickBest(collected, name, coords);
    }

    if (!best) {
      return { walk, spot, query, verdict: 'NOT_FOUND', score: 0, best: null, errorMessage: null };
    }
    if (best.score < MATCH_THRESHOLD) {
      return { walk, spot, query, verdict: 'NAME_MISMATCH', score: best.score, best: toBest(best.doc), errorMessage: null };
    }
    return { walk, spot, query, verdict: 'OK', score: best.score, best: toBest(best.doc), errorMessage: null };
  } catch (error) {
    if (error instanceof FatalApiError) throw error;
    return {
      walk,
      spot,
      query,
      verdict: 'ERROR',
      score: 0,
      best: null,
      errorMessage: error instanceof Error ? error.message : String(error),
    };
  }
}

/* ----------------------------- 리포트 ----------------------------- */

const VERDICT_LABEL: Record<Verdict, string> = {
  OK: '정상',
  NOT_FOUND: '검색되지 않음 (폐업·이전 의심)',
  NAME_MISMATCH: '이름이 크게 다름 (상호 변경 의심)',
  ERROR: '점검 실패',
};

function buildReport(results: CheckResult[], options: CliOptions, today: string): string {
  const suspicious = results.filter((r) => r.verdict === 'NOT_FOUND' || r.verdict === 'NAME_MISMATCH');
  const errors = results.filter((r) => r.verdict === 'ERROR');
  const ok = results.filter((r) => r.verdict === 'OK');
  const walkCount = new Set(results.map((r) => r.walk.id)).size;

  const lines: string[] = [];
  lines.push('# WalkHere 스팟 감시 리포트');
  lines.push('');
  lines.push(
    `- 점검일: ${today} (KST) · 대상: ${options.includeDrafts ? '모든 코스(초안 포함)' : '공개 코스'} ${walkCount}개 / 스팟 ${results.length}곳`,
  );
  lines.push('- 방법: 카카오 로컬 키워드 검색 결과와 저장된 스팟명을 비교 (이 도구는 데이터를 수정하지 않습니다)');
  lines.push('');
  lines.push('## 요약');
  lines.push('');
  lines.push('| 구분 | 건수 |');
  lines.push('|---|---|');
  lines.push(`| 정상 | ${ok.length} |`);
  lines.push(`| 의심 (확인 필요) | ${suspicious.length} |`);
  lines.push(`| 점검 실패 | ${errors.length} |`);
  lines.push('');

  lines.push(`## 의심 스팟 (${suspicious.length})`);
  lines.push('');
  if (suspicious.length === 0) {
    lines.push('의심되는 스팟이 없습니다.');
  } else {
    lines.push('| 코스 | 스팟 | 유형 | 판정 | 검색어 | 가장 비슷한 검색 결과 | 유사도 | 저장된 현장 상태 | 마지막 확인일 |');
    lines.push('|---|---|---|---|---|---|---|---|---|');
    for (const r of suspicious) {
      const best = r.best
        ? `[${escapeCell(r.best.name)}](${r.best.url}) · ${escapeCell(r.best.address)} · ${escapeCell(r.best.category)}`
        : '-';
      lines.push(
        `| ${escapeCell(r.walk.slug)} | ${r.spot.order_index}. ${escapeCell(r.spot.name_ko)} | ${r.spot.spot_type} | ${VERDICT_LABEL[r.verdict]} | ${escapeCell(r.query)} | ${best} | ${r.score.toFixed(2)} | ${r.spot.site_status ?? '미확인'} | ${r.spot.last_verified_at ?? '없음'} |`,
      );
    }
  }
  lines.push('');

  if (errors.length > 0) {
    lines.push(`## 점검 실패 (${errors.length})`);
    lines.push('');
    lines.push('네트워크 오류 등으로 조회하지 못한 스팟입니다. 폐업을 뜻하지 않으니 다음 실행이나 수동 실행으로 다시 확인하세요.');
    lines.push('');
    lines.push('| 코스 | 스팟 | 사유 |');
    lines.push('|---|---|---|');
    for (const r of errors) {
      lines.push(`| ${escapeCell(r.walk.slug)} | ${r.spot.order_index}. ${escapeCell(r.spot.name_ko)} | ${escapeCell(r.errorMessage ?? '')} |`);
    }
    lines.push('');
  }

  lines.push(`<details><summary>정상 스팟 (${ok.length})</summary>`);
  lines.push('');
  for (const r of ok) {
    lines.push(`- ${r.walk.slug} / ${r.spot.order_index}. ${r.spot.name_ko} → ${r.best?.name ?? '-'} (유사도 ${r.score.toFixed(2)})`);
  }
  lines.push('');
  lines.push('</details>');
  lines.push('');

  lines.push('## 다음 할 일');
  lines.push('');
  lines.push('- [ ] 의심 스팟을 지도·공식 채널로 직접 확인한다 (카카오 장소에 원래 없는 곳이면 그대로 둔다)');
  lines.push('- [ ] 폐업·변경이 맞으면 `data/initial-walks.json` 의 `site_status`, `last_verified_at` 을 고친다');
  lines.push('- [ ] `npm run validate:data` → `npm run generate:seed` 후 Supabase 에 반영한다');
  lines.push('');
  return lines.join('\n');
}

/* ----------------------------- 알림 ----------------------------- */

function buildWebhookText(suspicious: CheckResult[], errorCount: number, today: string): string {
  const header = `[WalkHere] 스팟 감시 ${today}: 의심 ${suspicious.length}곳${errorCount > 0 ? `, 점검 실패 ${errorCount}곳` : ''}`;
  const rows = suspicious.slice(0, WEBHOOK_MAX_LINES).map((r) => {
    const detail = r.best ? ` → ${r.best.name}` : '';
    return `- ${r.walk.slug} / ${r.spot.name_ko}: ${VERDICT_LABEL[r.verdict]}${detail}`;
  });
  const more = suspicious.length > WEBHOOK_MAX_LINES ? [`… 외 ${suspicious.length - WEBHOOK_MAX_LINES}곳 (리포트 참고)`] : [];
  const text = [header, ...rows, ...more].join('\n');
  return text.length > WEBHOOK_MAX_CHARS ? `${text.slice(0, WEBHOOK_MAX_CHARS - 1)}…` : text;
}

/** Discord 는 {content}, 그 외(Slack 등)는 {text} 형식으로 보냅니다. 웹훅 URL 은 로그에 남기지 않습니다. */
async function sendWebhook(rawUrl: string, text: string): Promise<void> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    console.warn('! MONITOR_WEBHOOK_URL 이 올바른 URL 이 아니어서 알림을 보내지 않았습니다.');
    return;
  }
  if (url.protocol !== 'https:') {
    console.warn('! MONITOR_WEBHOOK_URL 은 https 주소여야 합니다. 알림을 보내지 않았습니다.');
    return;
  }

  const isDiscord = /(^|\.)discord(app)?\.com$/.test(url.hostname);
  const payload = isDiscord ? { content: text } : { text };
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) console.warn(`! 웹훅 알림 전송 실패 (HTTP ${response.status})`);
    else console.log('웹훅 알림을 보냈습니다.');
  } catch (error) {
    console.warn(`! 웹훅 알림 전송 실패: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function writeGithubOutput(values: Record<string, string | number>): void {
  const target = process.env.GITHUB_OUTPUT;
  if (!target) return;
  const content = Object.entries(values)
    .map(([key, value]) => `${key}=${value}\n`)
    .join('');
  appendFileSync(target, content);
}

/* ----------------------------- 실행 ----------------------------- */

async function main(): Promise<void> {
  loadEnvFiles();
  const options = parseArgs(process.argv.slice(2));

  const apiKey = process.env.KAKAO_REST_API_KEY?.trim() ?? '';
  if (apiKey === '') {
    console.error(
      'KAKAO_REST_API_KEY 가 없습니다. .env.local(로컬) 또는 GitHub Secrets(Actions)에 카카오 "REST API 키"를 설정하세요.',
    );
    process.exit(2);
  }

  const dataPath = resolve(process.cwd(), 'data/initial-walks.json');
  const parsed = LocalDataSchema.safeParse(JSON.parse(readFileSync(dataPath, 'utf8')));
  if (!parsed.success) {
    console.error('data/initial-walks.json 이 스키마와 맞지 않습니다. 먼저 npm run validate:data 를 실행하세요.');
    process.exit(2);
  }

  const targets: Array<{ walk: Walk; spot: Spot }> = [];
  let skippedPublicSpots = 0;
  for (const walk of parsed.data.walks) {
    if (!options.includeDrafts && !walk.is_published) continue;
    if (walk.data_tier === 'PUBLIC_DATA' && !options.includePublic) {
      skippedPublicSpots += walk.spots.length;
      continue;
    }
    for (const spot of [...walk.spots].sort((a, b) => a.order_index - b.order_index)) targets.push({ walk, spot });
  }
  console.log(`점검 대상: ${targets.length}곳 (${options.includeDrafts ? '초안 포함' : '공개 코스만'})`);
  if (skippedPublicSpots > 0) {
    console.log(`공공데이터(PUBLIC_DATA) 코스의 스팟 ${skippedPublicSpots}곳은 점검에서 제외했습니다 (--include-public 으로 포함).`);
  }

  const results: CheckResult[] = [];
  try {
    for (const [index, target] of targets.entries()) {
      const result = await checkSpot(apiKey, target.walk, target.spot);
      results.push(result);
      console.log(`[${index + 1}/${targets.length}] ${target.spot.name_ko}: ${VERDICT_LABEL[result.verdict]}`);
      await sleep(REQUEST_DELAY_MS);
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(2);
  }

  if (results.length > 0 && results.every((r) => r.verdict === 'ERROR')) {
    console.error('모든 스팟 조회에 실패했습니다. 네트워크 또는 API 상태를 확인하세요.');
    process.exit(2);
  }

  const today = getKstDateString();
  const suspicious = results.filter((r) => r.verdict === 'NOT_FOUND' || r.verdict === 'NAME_MISMATCH');
  const errorCount = results.filter((r) => r.verdict === 'ERROR').length;

  writeFileSync(resolve(process.cwd(), options.outPath), buildReport(results, options, today), 'utf8');
  console.log(`리포트를 저장했습니다: ${options.outPath} (의심 ${suspicious.length}곳, 점검 실패 ${errorCount}곳)`);

  writeGithubOutput({ suspicious_count: suspicious.length, error_count: errorCount, report_path: options.outPath });

  const webhookUrl = process.env.MONITOR_WEBHOOK_URL?.trim() ?? '';
  if (options.sendWebhook && webhookUrl !== '' && (suspicious.length > 0 || errorCount > 0)) {
    await sendWebhook(webhookUrl, buildWebhookText(suspicious, errorCount, today));
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(2);
});
