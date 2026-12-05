# CLAUDE.md — WalkHere (워크히어) MVP

K-영화·드라마 촬영지 및 배경지 **도보 코스 안내 PWA**. 한/영/일/번체중국어 4개 언어(`/ko`, `/en`, `/ja`, `/zh-tw`).

## 핵심 원칙

1. **로컬 폴백 우선**: `.env.local` 에 Supabase 키가 없으면 `data/initial-walks.json` 을 읽어 100% 동작해야 한다. 키가 있으면 Supabase 로 자동 전환되고, 조회가 실패하거나 DB 가 비어 있으면 다시 로컬로 폴백한다. (`src/lib/data.ts`)
2. **지어내지 않는다**: 확신할 수 없는 값(위경도, 도로명 주소, 운영시간, 휴무일, 입장료, 개봉연도, 현장 상태, 확인일)은 `null` 또는 `"TODO_VERIFY"` 로 둔다. 추정으로 채우지 않는다. `npm run enrich:geo` 가 카카오 API 로 채운 좌표·소요시간은 *미검증 값*이며 `last_verified_at` 은 사람이 확인하기 전까지 `null` 로 둔다.
3. **저작권**: 공식 영화·드라마 스틸컷/포스터 이미지를 쓰거나 URL 을 넣지 않는다. 장면은 **텍스트 묘사** + 작품 대표색 그라데이션 + 아이콘 워터마크(`ThemeCover`, `works.theme_color`)만 사용한다. 대사 인용도 하지 않는다.
4. **검수 상태를 숨기지 않는다**: `scene_verified=false` 이면 UI 에 "장면 정보 검수 전" 배지를 보여준다(주변 명소 `LANDMARK` 는 제외). 좌표가 없거나 카카오맵 키가 없으면 지도 대신 안내 문구를 보여준다.
6. **공개는 검수 후에만**: `walks.is_published` 기본값은 `false`. 홈·sitemap 은 `is_published=true` 코스만 노출하고, `?preview=true` 로만 비공개 초안을 미리 본다(noindex). 공개 코스의 스팟은 `source_urls` 가 1개 이상 있어야 한다 (`npm run validate:data` 가 검사).
7. **휴무 정보의 3가지 상태**: `closed_days` 는 `["MON"]`(휴무 요일), `[]`(연중무휴로 *확인됨*), `null`(미확인). 확인 못 한 것을 `[]` 로 적지 않는다.
5. **단일 원본**: `data/initial-walks.json` 이 원본이고 `supabase/seed.sql` 은 `npm run generate:seed` 로 생성한다. 둘을 손으로 따로 고치지 않는다.

## v4 기능 요약

| 기능 | 위치 | 메모 |
|---|---|---|
| 4개 국어 (ko/en/ja/zh-tw) | `lib/i18n.ts`, `lib/legal-content.ts`, `middleware.ts` | URL 은 `/zh-tw`, HTML lang/hreflang 은 `zh-TW`. 번역 필드 `*_ja`/`*_zh_tw` 는 선택, 비면 en 폴백 |
| 포토카드 | `components/PhotoCardModal.tsx` | Canvas 만 사용, 서버 전송 없음 |
| 내 주변 성지 지도 | `app/[lang]/map/`, `components/GlobalMapView.tsx`, `lib/kakao-sdk.ts`, `lib/map-spots.ts` | `MarkerClusterer`(libraries=clusterer), KST 휴무 필터, 내 위치(브라우저 안에서만) |
| 어드민 | `app/admin/`, `app/api/admin/**`, `components/admin/**`, `lib/admin-*.ts`, `lib/supabase-admin.ts` | `ADMIN_PASSWORD` + HTTP-only 쿠키, service_role 은 서버에서만 |
| 스팟 감시 배치 | `scripts/monitor-spots.ts`, `.github/workflows/monthly-spot-monitor.yml` | 매월 1일 09:00 KST, 의심 스팟이면 GitHub Issue 생성 |

## v4.1 대량 데이터 구조

- `course_format = 'SPOT_COLLECTION'`: 핀만 표시, Polyline·번호 연결선 없음 (`lib/course-format.ts` 의 `hasRoute()`). 소요시간·거리 추정 대상 아님.
- `walks.data_tier`: `'CURATED'`(기본, 검수) | `'PUBLIC_DATA'`(공공데이터 자동 생성). JSON 에 필드가 없으면 CURATED 로 취급(`?? 'CURATED'`). PUBLIC_DATA 는 `scene_verified=false`, scene/photo_tip=`TODO_VERIFY`, `DataTierBadge` 표시.
- 목록 계열(홈·검색·저장)은 `WalkListItem`(`lib/walk-list.ts`, 스팟은 id/type/검수/이름만)만 클라이언트로 넘긴다. 전체 `WalkWithRelations` 를 목록에 넘기지 말 것.
- `lib/data.ts`: 로컬 JSON 파싱은 모듈 단위로 메모, Supabase 는 200개씩 페이지 로드, `getWalkBySlug` 는 단건 조회 후 로컬 폴백.
- 병합 정책(`scripts/lib/merge-data.ts`): CURATED 는 덮어쓰지 않음, PUBLIC_DATA 는 CURATED 가 오면 승격 교체, 스팟 id 전역 유일. 모든 쓰기는 `.tmp` → rename + `.bak`.
- 공공데이터 id 는 UUID v5(고정 네임스페이스)로 결정적이라 재실행해도 중복되지 않는다.
- `walks/[slug]/opengraph-image.tsx` 는 큰 JSON 때문에 Node 런타임. Edge 로 되돌리지 말 것.
- `generate-seed.mjs`: INSERT 300행씩 분할, 스팟 1000개 초과 시 `supabase/seed-spots/` 로 파일 분할.

## 기술 스택

Next.js 15 (App Router, TypeScript strict) · React 19 · Tailwind CSS 3 · Zod · 카카오맵 JS SDK(`NEXT_PUBLIC_KAKAO_MAP_APP_KEY`, 키가 없으면 안내 UI) · `@supabase/supabase-js`

UI 라이브러리(v3): `lucide-react`(라인 아이콘 전부) · `vaul`(모바일 바텀시트) · `embla-carousel-react`(홈 Now Trending 캐러셀) · `fuse.js`(한/영 오타 허용 검색)

## 폴더 구조

```
.
├─ CLAUDE.md / SETUP_GUIDE.md
├─ data/
│  ├─ initial-walks.json        # 로컬 폴백 + 시드 원본
│  └─ VERIFY_CHECKLIST.md       # 사람이 채워야 할 lat/lng·운영 정보
├─ .github/workflows/monthly-spot-monitor.yml   # 월 1회 감시 + 이슈 자동 생성
├─ supabase/
│  ├─ migrations/001_init.sql   # 테이블·인덱스·RLS
│  └─ seed.sql                  # (자동 생성) JSON 의 모든 코스(공개/비공개)
├─ scripts/
│  ├─ extract-walk.ts           # 비정형 텍스트 → Walk JSON 초안 (Gemini/OpenAI)
│  ├─ raw-input.txt             # 더미 입력
│  ├─ enrich-geo.ts             # 카카오 로컬 API 로 lat/lng·duration_min 자동 채우기
│  ├─ monitor-spots.ts          # 카카오 로컬 검색으로 폐업·상호 변경 의심 스팟 점검 → monitor-report.md
│  ├─ validate-data.ts          # JSON 검증
│  ├─ generate-seed.mjs         # JSON → seed.sql
│  └─ README.md
├─ public/                      # sw.js, icons/
└─ src/
   ├─ middleware.ts             # 언어 prefix 없는 경로 → /ko (/admin·/api 는 제외)
   ├─ app/
   │  ├─ globals.css
   │  ├─ manifest.ts / robots.ts / sitemap.ts
   │  ├─ admin/                 # 운영자 화면 (자체 root layout, noindex). page.tsx = 설정 안내 / 로그인 / 대시보드
   │  ├─ api/admin/             # login · logout · reports(+[id]) · requests(+[id]) — 서버 전용, service_role 사용
   │  └─ [lang]/                # root layout (html lang 설정)
   │     ├─ layout.tsx · page.tsx · not-found.tsx   # layout: Header + BottomNav(모바일 4탭)
   │     ├─ about/ · privacy/       # 안내·법적 페이지 (본문은 lib/legal-content.ts, 운영자/시행일/이메일은 lib/site.ts)
   │     ├─ map/page.tsx            # 내 주변 성지 통합 지도 (GlobalMapView)
   │     ├─ search/page.tsx         # 즉시 검색 (SearchView)
   │     ├─ saved/page.tsx          # 저장함 (SavedView, noindex)
   │     └─ walks/[slug]/page.tsx   # generateMetadata + WalkDetail (지도 + 바텀시트/분할)
   ├─ components/               # 'use client' 는 상태/브라우저 API 를 쓰는 파일에만
   └─ lib/
      ├─ schema.ts              # Zod 스키마 + 타입 (단일 타입 원본)
      ├─ data.ts                # Supabase ↔ 로컬 JSON 로더 (서버 전용 사용)
      ├─ supabase.ts            # 클라이언트 팩토리 (키 없으면 null, anon 키)
      ├─ supabase-admin.ts      # service_role 클라이언트 (서버 전용!)
      ├─ admin-config.ts / admin-auth.ts / admin-types.ts   # 어드민 환경변수 점검 / 세션·가드 (서버 전용) / 공용 타입
      ├─ kakao-sdk.ts           # 카카오맵 SDK 로더 (clusterer 포함, WalkMap·GlobalMapView 공유)
      ├─ map-spots.ts           # 통합 지도용 스팟 변환 (유효 좌표만)
      ├─ i18n.ts                # 4개 국어 사전 / field() / 로케일 헬퍼 / formatDuration()
      ├─ geo.ts                 # 좌표 유효성, TODO_VERIFY 판별
      ├─ closed-days.ts         # KST 요일 계산, 휴무 배지 문구
      ├─ preview.ts             # ?preview=true 판별, 링크 유지
      ├─ use-preview.ts         # 클라이언트에서 preview 여부 읽기 (탭/언어 링크 유지용)
      ├─ saved-walks.ts         # useSavedWalks: localStorage 북마크 (useSyncExternalStore, 하이드레이션 안전)
      ├─ use-media-query.ts     # SSR 에서는 null 을 돌려주는 matchMedia 훅
      ├─ sheet.ts               # 바텀시트 snapPoints/높이 상수 [0.35, 0.65, 0.95]
      ├─ spot-focus.ts          # 핀 클릭 → 스팟 카드 스크롤+강조
      ├─ theme.ts               # theme_color → 그라데이션 (+ OG 용 getThemeStops)
      ├─ og.ts                  # OG 이미지 크기 / Noto Sans KR·JP·TC 로더 (실패 시 영문 폴백)
      ├─ walk-meta.ts           # 장면 검수 수준, 지역 필터 칩 계산
      ├─ map-links.ts           # 네이버/카카오/구글 길찾기 링크
      └─ site.ts
```

## 코딩 규칙

- Next.js 15: `params` 는 **Promise** 이므로 `await params` 한다.
- `'use client'` 가 필요한 파일: `useState/useEffect`, 이벤트 핸들러, `window/document/navigator/localStorage`, `vaul`·`embla-carousel-react` 를 쓰는 컴포넌트, 카카오맵 SDK 를 쓰는 컴포넌트(`WalkMap`).
- 모달/토스트는 `createPortal(document.body)` 로 렌더링한다 (바텀시트의 transform 안에서 `position: fixed` 가 깨지는 것을 막기 위해).
- 모바일 하단 탭바 높이만큼 페이지 아래 여백을 확보한다 (`Footer` 의 `pb-28 md:pb-8`). 코스 상세에서는 탭바/푸터를 숨긴다.
- 코스 상세에서 시트(`WalkSheet`)와 데스크톱 패널은 **동시에 렌더링하지 않는다** (`spot-{n}` id 중복 방지). 데이터 로딩(`lib/data.ts`)은 서버 컴포넌트/라우트에서만 호출한다.
- 사용자에게 보이는 문구는 `src/lib/i18n.ts` 사전에 ko/en/ja/zh-tw 를 **모두** 추가한다 (ko 가 타입 기준이라 하나라도 빠지면 타입 오류).
- DB/JSON 텍스트는 `*_ko` / `*_en` 필수 + `*_ja` / `*_zh_tw` 선택 컬럼으로 두고 `field(lang, row, 'title')` 로 고른다. 번역이 비어 있으면 en → ko 순으로 자동 폴백한다. 공개 코스(is_published)는 ja/zh_tw 를 모두 채워야 `npm run validate:data` 를 통과한다. 번역을 억지로 지어내지 말고, 모르면 비워 둔다.
- 포토카드(`PhotoCardModal`)는 브라우저 Canvas 로만 처리하며 사진을 서버로 보내지 않는다. 이 동작을 바꾸면 개인정보처리방침(`legal-content.ts`)도 함께 고친다.
- 타입은 `src/lib/schema.ts` 의 Zod 스키마에서 `z.infer` 로만 만든다. 별도 수기 타입을 중복 정의하지 않는다.
- 코드 생략(`// ...`) 금지. 파일은 항상 완전한 형태로 유지한다.
- `spot_reports`, `walk_requests` 에 insert 할 때는 `.select()` 를 체이닝하지 않는다 (select 정책이 없음).
- OG 이미지(`opengraph-image.tsx`)는 Edge Runtime + `next/og`. 폰트는 `src/lib/og.ts` 가 언어별 Google Fonts(Noto Sans KR/JP/TC) 서브셋을 fetch 하고, 실패하면 영문 문구로 폴백한다. satori 는 flex 레이아웃/hex 색만 안정적이므로 `display:'flex'`, `getThemeStops()` 를 쓴다.

## 금지 사항

- 공식 스틸컷/포스터 이미지, 외부 이미지 URL 하드코딩
- 검증되지 않은 위경도·주소·운영시간·입장료·휴무일 입력
- `service_role` 키(`SUPABASE_SERVICE_ROLE_KEY`)·`ADMIN_PASSWORD` 를 `NEXT_PUBLIC_*` 변수나 클라이언트 코드·로그·커밋에 넣기. `supabase-admin.ts` / `admin-auth.ts` 는 `'use client'` 파일에서 import 하지 않는다
- `.env.local` 커밋 (`.gitignore` 에 포함됨)
- AI 초안을 검수 없이 `is_published=true` 로 배포
- `works/walks/spots` 에 대한 public write 정책 추가 (public insert 는 `spot_reports`, `walk_requests` 만 허용)

## 지도 탭 · 어드민 · 감시 배치 규칙

- 지도 탭은 카카오 SDK 를 `src/lib/kakao-sdk.ts` 로만 불러온다 (`libraries=clusterer` 포함, `WalkMap` 과 공유). 좌표가 없는 스팟은 핀으로 올리지 않고(`buildMapSpots`) 추측해서 채우지 않는다. 내 위치(`navigator.geolocation`)는 브라우저 안에서 거리 계산에만 쓰고 서버로 보내지 않는다 — 이 동작을 바꾸면 개인정보처리방침도 함께 고친다.
- `/admin` 은 운영자 전용이라 **한국어 고정 문구**를 쓴다 (4개 국어 사전 대상 아님). 어드민 API 는 반드시 `requireAdmin(request)` 로 시작하고, 응답은 `jsonNoStore` 로 캐시를 막는다. 서비스 워커(`public/sw.js`)는 `/admin`, `/api/` 를 캐시하지 않는다.
- 어드민이 승인한 제보는 `spots.site_status` 와 `last_verified_at`(오늘, KST) 을 바꾼다. DB 만 바뀌므로 `data/initial-walks.json` 도 같은 값으로 고쳐야 다음 seed 때 덮어써지지 않는다.
- `monitor-spots.ts` 는 **리포트만** 만들고 데이터를 고치지 않는다. 의심 판정은 "확인 후보"이지 폐업 확정이 아니다.

## 자주 쓰는 명령

```bash
npm run dev            # 개발 서버 (http://localhost:3000 → /ko)
npm run build && npm start
npm run typecheck      # tsc --noEmit
npm run validate:data  # data/initial-walks.json 검증
npm run enrich:geo     # 카카오 로컬 API 로 빈 좌표·소요시간 채우기 (KAKAO_REST_API_KEY 필요, --dry-run 지원)
npm run generate:seed  # supabase/seed.sql 재생성
npm run extract        # scripts/raw-input.txt → scripts/output/*.draft.json, *.review.md
npm run import:kcisa  # data/raw/kcisa-locations.csv → SPOT_COLLECTION + PUBLIC_DATA 병합 (--dry-run, --map, --media, --source-url)
npm run merge:batches  # data/batches/*.json → initial-walks.json 병합 (--dry-run, --skip-invalid, --replace-public)
npm run monitor:spots  # 폐업·상호 변경 의심 스팟 점검 → monitor-report.md (KAKAO_REST_API_KEY 필요, --all / --no-webhook / --out)
```
