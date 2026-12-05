/**
 * 비정형 텍스트(scripts/raw-input.txt) -> Walk JSON 초안 + 검수용 Markdown
 *
 * 실행:
 *   npm run extract                       # 환경변수에 있는 키로 자동 선택 (Gemini 우선)
 *   npm run extract -- --provider openai  # 제공자 강제 지정 (gemini | openai)
 *   npm run extract -- --input scripts/my-notes.txt
 *
 * 필요한 환경변수 (.env.local 또는 쉘 환경변수, NEXT_PUBLIC_ 접두사 없음):
 *   GEMINI_API_KEY  (선택: GEMINI_MODEL, 기본 gemini-2.5-flash)
 *   OPENAI_API_KEY  (선택: OPENAI_MODEL, 기본 gpt-4o-mini)
 *
 * 출력 (scripts/output/ — git 에 올라가지 않음):
 *   <walk-slug>.draft.json   WalkDraftSchema 를 통과한 초안
 *   <walk-slug>.review.md    사람이 검수할 체크리스트(미확인 항목 표시)
 *
 * 안전장치:
 *   - 원문에 명시되지 않은 lat/lng 는 강제로 null 로 되돌립니다. (좌표 할루시네이션 방지)
 *   - 원문에 없는 운영시간/입장료/주소는 "TODO_VERIFY" 또는 null 이어야 합니다.
 *   - scene_verified 는 항상 false, last_verified_at / site_status 는 항상 null 로 초기화합니다.
 *   - closed_days 는 원문에 휴무 요일이 명시된 경우에만 유지하고, 아니면 null(미확인)로 둡니다.
 *   - source_urls 는 원문에 실제로 등장하는 URL 만 남기고, access_status 는 UNKNOWN 으로 초기화합니다.
 *   - is_published 는 항상 false 로 강제합니다.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  ACCESS_STATUSES,
  COURSE_FORMATS,
  DAY_CODES,
  DIFFICULTIES,
  MEDIA_TYPES,
  SPOT_TYPES,
  TODO_VERIFY,
  WalkDraftSchema,
  type WalkDraft,
} from '../src/lib/schema';

type Provider = 'gemini' | 'openai';

interface CliArgs {
  provider: Provider | null;
  input: string;
}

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

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { provider: null, input: 'scripts/raw-input.txt' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--provider') {
      const value = argv[i + 1];
      if (value !== 'gemini' && value !== 'openai') {
        throw new Error('--provider 는 gemini 또는 openai 여야 합니다.');
      }
      args.provider = value;
      i += 1;
    } else if (arg === '--input') {
      const value = argv[i + 1];
      if (!value) throw new Error('--input 뒤에 파일 경로가 필요합니다.');
      args.input = value;
      i += 1;
    }
  }
  return args;
}

function chooseProvider(requested: Provider | null): Provider {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  if (requested === 'gemini') {
    if (!hasGemini) throw new Error('GEMINI_API_KEY 가 설정되어 있지 않습니다.');
    return 'gemini';
  }
  if (requested === 'openai') {
    if (!hasOpenAI) throw new Error('OPENAI_API_KEY 가 설정되어 있지 않습니다.');
    return 'openai';
  }
  if (hasGemini) return 'gemini';
  if (hasOpenAI) return 'openai';
  throw new Error('GEMINI_API_KEY 또는 OPENAI_API_KEY 중 하나를 .env.local 에 설정하세요.');
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** LLM 이 ```json 코드펜스로 감싸 답한 경우를 대비 */
function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  const body = fenced ? fenced[1] : trimmed;
  return JSON.parse(body);
}

/* ----------------------------- 프롬프트 ----------------------------- */

function buildPrompt(rawText: string): string {
  return `You are a careful data-entry assistant for "WalkHere", a bilingual (Korean/English) walking-route guide for K-drama and K-film locations.

TASK
Read the RAW NOTES below and produce ONE JSON object describing one work and one walking route (walk) with its spots.

STRICT RULES (very important)
1. Output ONLY a single JSON object. No markdown, no commentary.
2. NEVER invent facts. If a value is not explicitly stated in the RAW NOTES:
   - lat, lng: null
   - address_ko, address_en, hours_info, admission_fee: "${TODO_VERIFY}" (or null if truly irrelevant)
   - distance_km, duration_min, release_year: null
3. lat/lng may be filled ONLY when the RAW NOTES literally contain those coordinates. Both or neither.
4. Always set: site_status = null, last_verified_at = null, scene_verified = false, access_status = "UNKNOWN", is_published = false.
5. Do NOT include image URLs, official still-cut descriptions, or copyrighted dialogue. Describe scenes briefly in your own words; stay vague if unsure.
6. All *_ko fields in natural Korean, all *_en fields in natural English.
7. spot_type: "FILMING" if the notes say it was an actual filming location; "STORY" if it is only a setting/historical background; "LANDMARK" if it is just a nearby sight on the route that is not tied to the work. If unclear, use "STORY".
   closed_days: weekday codes (${DAY_CODES.join(', ')}) ONLY if the notes explicitly state the weekly closing day(s); [] only if the notes explicitly say it is open every day; otherwise null (unknown).
   source_urls: only URLs that literally appear in the RAW NOTES, otherwise [].
   course_format: "WALK" if the stops can be linked on foot, "TRANSIT_MINI" if subway/bus + walking is needed, "DRIVE_DAY_TRIP" if a car is effectively required. If unclear, use "WALK".
8. order_index starts at 1 and is consecutive. slug values are lowercase kebab-case ASCII.
9. region_key is a lowercase ASCII key of the city/area (e.g. "jeonju").

JSON SHAPE
{
  "work": {
    "slug": string,
    "title_ko": string, "title_en": string,
    "media_type": ${MEDIA_TYPES.map((v) => `"${v}"`).join(' | ')},
    "release_year": number | null,
    "description_ko": string | null, "description_en": string | null,
    "theme_color": null
  },
  "walk": {
    "slug": string,
    "title_ko": string, "title_en": string,
    "summary_ko": string, "summary_en": string,
    "region_key": string, "region_ko": string, "region_en": string,
    "duration_min": number | null, "distance_km": number | null,
    "difficulty": ${DIFFICULTIES.map((v) => `"${v}"`).join(' | ')} | null,
    "transport_note_ko": string | null, "transport_note_en": string | null,
    "course_format": ${COURSE_FORMATS.map((v) => `"${v}"`).join(' | ')},
    "is_trending": false, "is_published": false,
    "spots": [
      {
        "order_index": number,
        "name_ko": string, "name_en": string,
        "address_ko": string | null, "address_en": string | null,
        "lat": number | null, "lng": number | null,
        "spot_type": ${SPOT_TYPES.map((v) => `"${v}"`).join(' | ')},
        "site_status": null, "last_verified_at": null,
        "scene_ko": string, "scene_en": string, "scene_verified": false,
        "photo_tip_ko": string, "photo_tip_en": string,
        "hours_info": string | null, "admission_fee": string | null,
        "closed_days": (${DAY_CODES.map((v) => `"${v}"`).join(' | ')})[] | null,
        "source_urls": string[],
        "access_status": ${ACCESS_STATUSES.map((v) => `"${v}"`).join(' | ')}
      }
    ]
  }
}

RAW NOTES
"""
${rawText}
"""`;
}

/* ----------------------------- LLM 호출 ----------------------------- */

async function callGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY as string;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API 오류 ${response.status}: ${await response.text()}`);
  }
  const json = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  if (text.trim() === '') throw new Error('Gemini 응답이 비어 있습니다.');
  return text;
}

async function callOpenAI(prompt: string): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY as string;
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You output only valid JSON and never invent facts.' },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API 오류 ${response.status}: ${await response.text()}`);
  }
  const json = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const text = json.choices?.[0]?.message?.content ?? '';
  if (text.trim() === '') throw new Error('OpenAI 응답이 비어 있습니다.');
  return text;
}

/* ----------------------------- 후처리 ----------------------------- */

/** 원문에 그 숫자가 실제로 등장하는지 확인 (좌표 할루시네이션 방지) */
function appearsInText(rawText: string, value: number): boolean {
  const text = rawText.replace(/\s+/g, '');
  const candidates = new Set<string>([String(value), value.toFixed(4), value.toFixed(5), value.toFixed(6)]);
  for (const candidate of candidates) {
    if (text.includes(candidate)) return true;
  }
  return false;
}

interface SanitizeReport {
  coordsRemoved: string[];
  urlsRemoved: string[];
}

function sanitizeDraft(draft: WalkDraft, rawText: string): { draft: WalkDraft; report: SanitizeReport } {
  const report: SanitizeReport = { coordsRemoved: [], urlsRemoved: [] };

  const spots = draft.walk.spots.map((spot, index) => {
    let { lat, lng } = spot;
    const supported =
      lat !== null && lng !== null && appearsInText(rawText, lat) && appearsInText(rawText, lng);
    if (!supported && (lat !== null || lng !== null)) {
      report.coordsRemoved.push(`${index + 1}. ${spot.name_ko}`);
      lat = null;
      lng = null;
    }
    // 원문에 실제로 등장하는 URL 만 출처로 인정 (출처 할루시네이션 방지)
    const sourceUrls = spot.source_urls.filter((url) => rawText.includes(url));
    if (sourceUrls.length !== spot.source_urls.length) {
      report.urlsRemoved.push(`${index + 1}. ${spot.name_ko}`);
    }
    return {
      ...spot,
      order_index: index + 1,
      lat,
      lng,
      site_status: null,
      last_verified_at: null,
      scene_verified: false,
      source_urls: sourceUrls,
      access_status: 'UNKNOWN' as const,
    };
  });

  return {
    draft: {
      work: draft.work,
      walk: { ...draft.walk, is_published: false, is_trending: false, spots },
    },
    report,
  };
}

/* ----------------------------- 출력 ----------------------------- */

function buildFinalWalkJson(draft: WalkDraft): Record<string, unknown> {
  const workId = randomUUID();
  const walkId = randomUUID();
  const { spots, ...walkBase } = draft.walk;
  return {
    work: { id: workId, ...draft.work },
    walk: {
      id: walkId,
      work_id: workId,
      ...walkBase,
      spots: spots.map((spot) => ({ id: randomUUID(), walk_id: walkId, ...spot })),
    },
  };
}

function isTodo(value: string | null): boolean {
  return value === null || value === TODO_VERIFY || value.trim() === '';
}

function buildReviewMarkdown(draft: WalkDraft, report: SanitizeReport, provider: Provider): string {
  const { work, walk } = draft;
  const lines: string[] = [];
  lines.push(`# 검수 체크리스트 — ${walk.title_ko}`);
  lines.push('');
  lines.push(`- 생성 제공자: ${provider}`);
  lines.push(`- 작품: ${work.title_ko} / ${work.title_en} (${work.media_type}, ${work.release_year ?? '연도 미상'})`);
  lines.push(`- 지역: ${walk.region_ko} / ${walk.region_en}`);
  lines.push(`- 예상 소요시간: ${walk.duration_min ?? 'null'}분 / 거리: ${walk.distance_km ?? 'null'}km`);
  lines.push(`- 코스 형식(course_format): ${walk.course_format} (WALK / TRANSIT_MINI / DRIVE_DAY_TRIP 중 맞는지 확인)`);
  lines.push('');
  lines.push('> 이 파일은 AI 가 만든 **초안**입니다. 아래 항목을 네이버 로드뷰/지도, 공식 안내 페이지에서 직접 확인한 뒤');
  lines.push('> `data/initial-walks.json` 에 옮기고 `npm run generate:seed` 로 seed.sql 을 갱신하세요.');
  lines.push('');

  if (report.coordsRemoved.length > 0) {
    lines.push('## ⚠️ 원문에 근거가 없어 좌표를 제거한 스팟');
    report.coordsRemoved.forEach((name) => lines.push(`- ${name}`));
    lines.push('');
  }

  if (report.urlsRemoved.length > 0) {
    lines.push('## ⚠️ 원문에 없는 출처 URL 을 제거한 스팟');
    report.urlsRemoved.forEach((name) => lines.push(`- ${name}`));
    lines.push('');
  }

  lines.push('## 스팟별 확인 항목');
  lines.push('');
  for (const spot of walk.spots) {
    lines.push(`### ${spot.order_index}. ${spot.name_ko} (${spot.name_en}) — ${spot.spot_type}`);
    lines.push(`- [ ] 실제 촬영지/배경지 여부 확인 (scene_verified=false)`);
    lines.push(`- [ ] 위경도: ${spot.lat === null || spot.lng === null ? '**미입력 → 네이버 지도에서 확인**' : `${spot.lat}, ${spot.lng} (원문 근거 있음, 지도와 대조)`}`);
    lines.push(`- [ ] 도로명 주소: ${isTodo(spot.address_ko) ? '**TODO_VERIFY**' : spot.address_ko}`);
    lines.push(`- [ ] 운영시간/휴무일: ${isTodo(spot.hours_info) ? '**TODO_VERIFY**' : spot.hours_info}`);
    lines.push(`- [ ] 입장료: ${isTodo(spot.admission_fee) ? '**TODO_VERIFY**' : spot.admission_fee}`);
    lines.push(`- [ ] 휴무 요일(closed_days): ${spot.closed_days === null ? '**미확인(null)**' : spot.closed_days.length === 0 ? '연중무휴([])' : spot.closed_days.join(', ')}`);
    lines.push(`- [ ] 접근 가능 여부(access_status): ${spot.access_status} → OPEN / EXTERIOR_ONLY / RESTRICTED 확인`);
    lines.push(`- [ ] 출처 URL: ${spot.source_urls.length === 0 ? '**없음 → 공개 전 1개 이상 필요**' : spot.source_urls.join(' , ')}`);
    lines.push(`- [ ] 현장 상태(site_status): 미확인 → preserved / changed_business / exterior_only / set_removed 중 선택`);
    lines.push(`- [ ] last_verified_at: 직접 확인한 날짜(YYYY-MM-DD) 입력`);
    lines.push(`- 장면(KO): ${spot.scene_ko}`);
    lines.push(`- 포토 팁(KO): ${spot.photo_tip_ko}`);
    lines.push('');
  }
  return lines.join('\n');
}

/* ----------------------------- main ----------------------------- */

async function main(): Promise<void> {
  loadEnvFiles();
  const args = parseArgs(process.argv.slice(2));

  const inputPath = resolve(process.cwd(), args.input);
  if (!existsSync(inputPath)) {
    throw new Error(`입력 파일을 찾을 수 없습니다: ${inputPath}`);
  }
  const rawText = readFileSync(inputPath, 'utf8');
  if (rawText.trim() === '') throw new Error('입력 파일이 비어 있습니다.');

  const provider = chooseProvider(args.provider);
  console.log(`[extract-walk] provider = ${provider}, input = ${args.input}`);

  const prompt = buildPrompt(rawText);
  const responseText = provider === 'gemini' ? await callGemini(prompt) : await callOpenAI(prompt);

  const parsedJson = extractJson(responseText);
  const validated = WalkDraftSchema.safeParse(parsedJson);
  if (!validated.success) {
    console.error('LLM 응답이 스키마 검증에 실패했습니다:');
    for (const issue of validated.error.issues) {
      console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
    const debugPath = resolve(process.cwd(), 'scripts/output/last-raw-response.json');
    mkdirSync(resolve(process.cwd(), 'scripts/output'), { recursive: true });
    writeFileSync(debugPath, responseText, 'utf8');
    console.error(`원본 응답을 저장했습니다: ${debugPath}`);
    process.exitCode = 1;
    return;
  }

  const { draft, report } = sanitizeDraft(validated.data, rawText);

  const baseSlug = slugify(draft.walk.slug) || 'walk-draft';
  const outDir = resolve(process.cwd(), 'scripts/output');
  mkdirSync(outDir, { recursive: true });

  const jsonPath = resolve(outDir, `${baseSlug}.draft.json`);
  const mdPath = resolve(outDir, `${baseSlug}.review.md`);
  writeFileSync(jsonPath, `${JSON.stringify(buildFinalWalkJson(draft), null, 2)}\n`, 'utf8');
  writeFileSync(mdPath, `${buildReviewMarkdown(draft, report, provider)}\n`, 'utf8');

  console.log(`완료!\n  JSON : ${jsonPath}\n  검수 : ${mdPath}`);
  if (report.coordsRemoved.length > 0) {
    console.log(`  (원문에 없는 좌표 ${report.coordsRemoved.length}건을 null 로 되돌렸습니다)`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
