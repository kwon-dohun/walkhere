# 운영 자동화 CLI 도구

## 1. `extract-walk.ts` — 비정형 메모 → Walk JSON 초안 + 검수 Markdown

블로그/기사/답사 메모처럼 정리되지 않은 텍스트를 읽어서, 앱 스키마에 맞는 **초안 JSON** 과 **검수용 Markdown** 을 만들어 줍니다.

### 준비

1. `.env.local` 에 키를 하나 이상 넣습니다. (NEXT_PUBLIC_ 접두사 금지 — 브라우저로 노출되면 안 됩니다)

   ```env
   GEMINI_API_KEY=여기에_키
   # 또는
   OPENAI_API_KEY=여기에_키
   ```

   선택: `GEMINI_MODEL`(기본 `gemini-2.5-flash`), `OPENAI_MODEL`(기본 `gpt-4o-mini`). 모델 이름이 바뀌었거나 사용할 수 없으면 이 값으로 교체하세요.

2. `scripts/raw-input.txt` 를 열어 조사한 메모로 교체합니다. (현재 파일은 형식을 보여주는 **가짜 더미**입니다.)

### 실행

```bash
npm run extract                          # Gemini 키가 있으면 Gemini, 없으면 OpenAI
npm run extract -- --provider openai     # 제공자 강제 지정
npm run extract -- --input scripts/my-notes.txt
```

### 결과 (`scripts/output/`, git 무시됨)

| 파일 | 설명 |
| --- | --- |
| `<slug>.draft.json` | `{ work, walk }` 형태 초안. id 는 UUID 로 자동 부여, `walk.spots[]` 포함 |
| `<slug>.review.md` | 스팟별 확인 체크박스 (좌표/주소/운영시간/현장 상태/확인일) |

### 안전장치

- 원문에 **그대로 등장하지 않는 좌표**는 자동으로 `null` 로 되돌립니다. (콘솔과 review.md 에 표시)
- 모르는 주소·운영시간·입장료는 `"TODO_VERIFY"` 로 남깁니다.
- `scene_verified=false`, `site_status=null`, `last_verified_at=null`, `access_status=UNKNOWN`, `is_published=false` 로 항상 초기화합니다.
- `source_urls` 는 원문에 실제로 등장하는 URL 만 남기고, 나머지는 제거합니다. `closed_days` 는 원문에 휴무 요일이 없으면 `null`(미확인)입니다.
- AI 초안은 **반드시 사람이 검수**한 뒤 사용하세요.

### 초안을 서비스에 반영하는 방법

1. `review.md` 의 체크리스트를 네이버 로드뷰/지도, 공식 안내 페이지로 확인하며 채웁니다.
2. `draft.json` 의 `work` 를 `data/initial-walks.json` 의 `works[]` 에, `walk` 를 `walks[]` 에 붙여넣습니다.
   (`is_published` 를 `true` 로 바꾸면 노출됩니다. 공개하려면 스팟마다 `source_urls` 가 1개 이상 있어야 하고, `course_format` 이 맞는지도 확인하세요. 검수 중에는 `?preview=true` 로 미리 볼 수 있어요.)
3. 검증 + SQL 갱신:

   ```bash
   npm run validate:data
   npm run generate:seed     # supabase/seed.sql 재생성 → SQL Editor 에 다시 붙여넣기
   ```

## 2. `enrich-geo.ts` — 좌표·소요시간 자동 채우기 (카카오 로컬 REST API)

```bash
# .env.local 에 KAKAO_REST_API_KEY (카카오 "REST API 키") 추가 후
npm run enrich:geo
npm run enrich:geo -- --dry-run     # 저장 없이 결과만 확인
```

1. `lat` 또는 `lng` 가 `null` 인 스팟을 순회합니다.
2. 1차 주소 검색(`address_ko`, 번호가 있는 실제 주소만) → 결과가 없으면 2차 키워드 검색(`name_ko`).
3. 결과 주소가 코스 지역(`region_ko`)을 포함하고, 키워드 결과는 장소명이 스팟 이름과 겹칠 때만 채택합니다. 실패한 스팟은 거절된 후보와 함께 콘솔에 출력됩니다.
4. 좌표가 2곳 이상인 코스 중 `duration_min` 이 `null` 인 코스에 예상 소요시간을 채웁니다.
   - 직선거리(Haversine) 합계 × 우회계수 1.3 ÷ 속도 + 스팟 수 × 체류시간, 5분 단위 반올림
   - `WALK` 4km/h + 20분, `TRANSIT_MINI` 15km/h + 25분, `DRIVE_DAY_TRIP` 40km/h + 40분 (스크립트 상단 `DURATION_RULES`)
5. 저장 후 `npm run validate:data` → `npm run generate:seed` 순서로 seed.sql 을 동기화하세요.

자동으로 채운 값은 검증된 값이 아닙니다. `last_verified_at` 은 변경하지 않으며, 기존 값과 `distance_km` 는 건드리지 않습니다.

## 3. `validate-data.ts` — 로컬 JSON 검증

```bash
npm run validate:data
```

Zod 스키마 검증 + 무결성(work_id, order_index 중복, lat/lng 쌍) 검사와 미확인 항목 개수 요약을 출력합니다.

## 4. `generate-seed.mjs` — JSON → `supabase/seed.sql`

```bash
npm run generate:seed
```

`data/initial-walks.json` 이 단일 원본입니다. JSON 을 고쳤다면 이 명령으로 seed.sql 을 다시 만드세요.

## 4. `monitor-spots.ts` — 월 1회 폐업·영업상태 감시

`data/initial-walks.json` 의 스팟을 카카오 로컬 키워드 검색으로 다시 조회해 **검색되지 않거나 상호가 크게 달라진 스팟**을 `monitor-report.md` 로 정리합니다. 데이터는 수정하지 않습니다.

```bash
npm run monitor:spots                  # 공개 코스만
npm run monitor:spots -- --all         # 비공개 초안 포함
npm run monitor:spots -- --out r.md    # 리포트 경로
npm run monitor:spots -- --no-webhook  # 알림 없이
```

- 필요: `KAKAO_REST_API_KEY` (REST API 키). 선택: `MONITOR_WEBHOOK_URL` (Discord/Slack 웹훅, https)
- 종료 코드: 0 = 점검 완료(의심이 있어도 0), 2 = 실행 불가(키 없음/키 오류/전부 실패)
- 자동 실행: `.github/workflows/monthly-spot-monitor.yml` (SETUP_GUIDE 8번)
- 카카오 장소 DB 에 원래 없는 곳(자연 지형, 사유지, 드라마 세트)은 항상 의심으로 나옵니다. "확인 후보"로 읽으세요.


## 5. `import-kcisa.ts` — 공공데이터 CSV → 촬영지 모음 (v4.1)

```bash
npm run import:kcisa -- --dry-run
npm run import:kcisa
```

옵션: `--input <경로>` `--data <경로>` `--dry-run` `--encoding utf-8|euc-kr` `--media drama|movie` `--map key=헤더,...` `--source-url <URL>` `--min-spots <n>` `--include-curated-works` `--no-backup` `--help`

CSV 는 `data/raw/kcisa-locations.csv` (UTF-8/EUC-KR 자동 감지). 드라마·영화만 작품별로 묶어 `SPOT_COLLECTION` + `PUBLIC_DATA` 코스로 만들고 `data/initial-walks.json` 에 병합합니다. CURATED 코스는 덮어쓰지 않습니다. 좌표는 한국 범위 안의 값만 사용하고, 아니면 `null` 입니다.

## 6. `merge-batches.ts` — 배치 JSON 병합 (v4.1)

```bash
npm run merge:batches -- --dry-run
npm run merge:batches
```

옵션: `--dir <폴더>`(기본 `data/batches`) `--data <경로>` `--dry-run` `--replace-public` `--skip-invalid` `--no-backup`

`_`·`.` 으로 시작하는 파일은 무시합니다. 형식 오류가 있으면 기본적으로 전체를 중단합니다.
