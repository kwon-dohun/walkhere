# SETUP_GUIDE — ZIP 을 푼 뒤 해야 할 일 (v4.1)

> 소요시간: 로컬 실행 5분 / Supabase 연결 10분 / 배포 10분 / 어드민·자동 감시 설정 15분
>
> v4 에서 늘어난 것: **4개 국어(한·영·일·번체)**, **포토카드**, **‘내 주변 성지’ 지도 탭**, **`/admin`**, **월 1회 스팟 감시(GitHub Actions)**. 자세한 설정은 7·8번을 보세요.
>
> v4.1 에서 늘어난 것: **촬영지 모음(`SPOT_COLLECTION`)**, **데이터 등급(`data_tier`)**, **공공데이터 CSV 일괄 적재**, **배치 JSON 병합**, 홈 '더 보기'. 대량 적재 방법은 9번을 보세요.

## ✅ 배포 전 최종 체크리스트 (5줄)

1. `.env.local` 에 키 4종 입력: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_KAKAO_MAP_APP_KEY`(JavaScript 키), `KAKAO_REST_API_KEY` (+ `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL`, `src/lib/site.ts` 의 운영자·시행일)
2. `npm run enrich:geo` 실행 → 좌표·소요시간 채운 뒤 `npm run generate:seed`
3. Supabase SQL Editor 에서 `supabase/migrations/001_init.sql` → `supabase/seed.sql` 순서로 적용
4. 카카오 디벨로퍼스 > 플랫폼 > Web 에 배포 도메인 등록 (등록 전에는 지도가 뜨지 않음)
5. 배포 후 OG 이미지(`/ko/opengraph-image`, 코스별 `/ko/walks/<slug>/opengraph-image`)와 `/ko/about`, `/ko/privacy`(및 `/en`, `/ja`, `/zh-tw`), `/ko/map` 확인
6. 어드민을 쓰려면 `ADMIN_PASSWORD`(12자 이상), `SUPABASE_SERVICE_ROLE_KEY` 를 **서버 환경변수로만** 등록 (7번). 자동 감시를 쓰려면 GitHub Secrets 등록 (8번)
7. 일본어·번체 번역(`*_ja`, `*_zh_tw`)과 법적 문안은 공개 전에 원어민 검수를 받으세요


---

## 1. `npm install` & 로컬 실행

필요: Node.js 18.18 이상 (권장 20 이상)

```bash
cd walkhere-mvp
npm install
npm run dev
```

브라우저에서 <http://localhost:3000> 접속 → 자동으로 `/ko` 로 이동합니다.
이 단계에서는 `.env.local` 이 **없어도** `data/initial-walks.json` 데이터로 모든 화면이 동작합니다. (홈 하단에 "데이터: 로컬 JSON" 표시)

확인 포인트

- 모바일: 하단 4탭(탐색 / 지도 / 검색 / 저장함). 데스크톱(md+)에서는 헤더 메뉴로 바뀝니다.
- 지도 탭(`/ko/map`): 좌표가 확인된 스팟을 클러스터 핀으로 모아 보고, `내 위치` · 반경 · `오늘 영업 중만 보기` · 코스 형식으로 거릅니다. 좌표가 거의 없거나 카카오맵 키가 없으면 안내 화면과 스팟 목록이 대신 나옵니다.
- 포토카드: 코스 상단 또는 스팟 카드의 `포토카드 만들기` → 사진 선택(기기 안에서만 처리, 서버 전송 없음) → 9:16 / 4:5 → PNG 저장·공유
- 홈: Now Trending 히어로 캐러셀(스와이프 + 점), 한 줄 퀵 필터(전체 / 코스 형식 / 지역), 공개 코스 카드 2개 (전주·영월. 나머지 3개는 비공개 초안), 카드 우상단 북마크
- 검색: 한/영 오타 허용 즉시 검색. 결과가 없으면 "코스 제작 요청하기" 모달 (아직 서버에는 저장되지 않음)
- 저장함: 북마크한 코스 (브라우저 localStorage)
- 코스 상세: 모바일은 지도 + 바텀시트(35/65/95%), 데스크톱은 왼쪽 타임라인 420px + 오른쪽 지도. 길찾기(네이버/카카오/구글), `Show to Driver`, `현장 상태 제보`
- 우측 상단 언어 드롭다운 (한국어 / English / 日本語 / 繁體中文). 번역이 없는 필드는 영어로 자동 폴백합니다.
- `?preview=true` 를 붙이면 탭 이동·언어 전환에서도 유지됩니다.
- 현재 모든 좌표가 `null` 이라 지도 대신 안내 문구가 보이는 것이 **정상**입니다. (아래 4번 참고)

추가 점검 명령

```bash
npm run typecheck      # 타입 검사
npm run validate:data  # JSON 데이터 검증
npm run build          # 프로덕션 빌드 확인

# v3 는 패키지 4개가 추가되었습니다 (lucide-react, vaul, embla-carousel-react, fuse.js).
# npm install 이 package.json 을 읽어 설치하며, 설치 전에는 타입 검사/빌드가 실패하는 것이 정상입니다.
```

---

## 2. Supabase 에 DB 만들기 (SQL Editor 복붙)

1. <https://supabase.com> 에서 새 프로젝트 생성
2. 왼쪽 메뉴 **SQL Editor → New query**
3. **순서 중요!**
   1. `supabase/migrations/001_init.sql` 내용을 **전체 복사 → 붙여넣기 → Run**
   2. 새 쿼리를 열어 `supabase/seed.sql` 내용을 **전체 복사 → 붙여넣기 → Run**
4. **Table Editor** 에서 `works`(5행), `walks`(5행), `spots`(20행), `spot_reports`(0행), `walk_requests`(0행) 확인
5. 이미 이전 버전 DB 가 있다면 `001_init.sql` 을 다시 실행해도 됩니다. 끝부분의 업그레이드 구문이 `theme_color`, 일본어·번체 번역 컬럼(`*_ja`, `*_zh_tw`), `spot_reports.resolved`, `walk_requests.status` / `admin_note` 를 추가하고 insert 정책을 갱신합니다. 이어서 `seed.sql` 도 다시 실행하세요.
   - ⚠️ `seed.sql` 은 `spots.site_status` / `last_verified_at` 도 JSON 값으로 덮어씁니다. 어드민에서 상태를 반영했다면 `data/initial-walks.json` 도 같은 값으로 고친 뒤 seed 를 다시 만드세요.

두 파일 모두 여러 번 실행해도 안전합니다. (`if not exists` / `on conflict do update`)

> RLS: `works/walks/spots` 는 누구나 읽기(공개된 walk 만), `spot_reports`·`walk_requests` 는 누구나 insert 만 가능합니다(조회·수정은 service_role 만). 제보·요청 내용은 `/admin`(7번) 또는 Supabase 대시보드(Table Editor)에서 볼 수 있습니다.

---

## 3. `.env.local` 설정

```bash
cp .env.example .env.local
```

Supabase **Project Settings → API** 에서 값을 복사해 채웁니다.

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...   # anon public 키만! service_role 키 금지 (NEXT_PUBLIC_ 변수에는 절대 넣지 않음)
NEXT_PUBLIC_KAKAO_MAP_APP_KEY=...      # 카카오 "JavaScript 키" (지도 표시용, 브라우저에 공개됨)
KAKAO_REST_API_KEY=...                 # 카카오 "REST API 키" (npm run enrich:geo 전용, 공개 금지)
```

> 카카오 키는 두 종류입니다. **JavaScript 키**는 브라우저 지도용이라 `NEXT_PUBLIC_` 접두사를 쓰고,
> **REST API 키**는 CLI 전용이라 접두사 없이 `.env.local` 에만 둡니다. (Vercel 에도 REST API 키는 넣지 않아도 됩니다)

어드민용 비밀 값(`ADMIN_PASSWORD`, `SUPABASE_SERVICE_ROLE_KEY`)은 `NEXT_PUBLIC_` 없이 7번에서 따로 설정합니다.

개발 서버를 재시작(`Ctrl+C` → `npm run dev`)하면 홈 하단 표시가 "데이터: Supabase" 로 바뀝니다.
키를 지우면 자동으로 로컬 JSON 으로 돌아갑니다.

코스 제작 요청 테스트: 검색에서 없는 작품명 입력 → `코스 제작 요청하기` → 전송 → Supabase `walk_requests` 테이블에 행이 생기면 성공. (Supabase 미연결이면 로컬 토스트만 나옵니다)

제보 테스트: 코스 상세 → `현장 상태 제보` → 전송 → Supabase `spot_reports` 테이블에 행이 생기면 성공.

---

## 4. 좌표·운영 정보 채우기 (중요)

대부분의 `lat/lng` 는 `null`, 일부 주소·운영시간·입장료는 `TODO_VERIFY` 입니다. (임의로 지어내지 않기 위함)

### 4-1. 카카오 디벨로퍼스 키 발급

1. <https://developers.kakao.com> 에 로그인 → **내 애플리케이션 → 애플리케이션 추가**
2. **앱 키** 화면에서 두 키를 복사합니다.
   - **JavaScript 키** → `NEXT_PUBLIC_KAKAO_MAP_APP_KEY` (지도 표시)
   - **REST API 키** → `KAKAO_REST_API_KEY` (좌표 자동 채우기)
3. **앱 설정**에서 **카카오맵** 서비스를 활성화합니다. (꺼져 있으면 로컬 API 가 403 을 돌려줍니다)
4. **플랫폼 → Web** 에 사이트 도메인을 등록합니다. (`http://localhost:3000`, 배포 도메인)

### 4-2. 좌표·소요시간 자동 채우기 → seed 반영

```bash
npm run enrich:geo        # 먼저 --dry-run 으로 확인하려면: npm run enrich:geo -- --dry-run
npm run validate:data     # 스키마/무결성 확인
npm run generate:seed     # supabase/seed.sql 동기화 (이후 SQL Editor 에 다시 Run)
```

`enrich:geo` 가 하는 일

- `lat/lng` 가 `null` 인 스팟을 카카오 로컬 API 로 조회합니다. (1차: `address_ko` 주소 검색, 2차: `name_ko` 키워드 검색)
- **오매칭 방지**: 결과 주소가 코스 지역(`region_ko`)에 속하고, 키워드 검색은 장소명이 스팟 이름과 겹칠 때만 채택합니다. 조건에 안 맞으면 `null` 로 두고 거절된 후보와 함께 콘솔에 출력합니다.
- 좌표가 2곳 이상인 코스 중 `duration_min` 이 `null` 인 코스에 **추정** 소요시간을 채웁니다. (직선거리 × 1.3 ÷ 형식별 속도 + 스팟당 체류시간. 기준값은 스크립트 상단에서 조정)
- 이미 값이 있는 좌표·소요시간은 덮어쓰지 않고, `distance_km` 와 `last_verified_at` 은 건드리지 않습니다.

> 자동으로 채운 값은 **검증된 값이 아닙니다.** 지도에서 핀이 실제 장소에 찍혔는지 눈으로 확인한 뒤 4-3 의 절차로 `last_verified_at` 을 입력하세요.
> 특히 사유지·세트·골목 같은 곳은 키워드 검색이 비슷한 이름의 다른 장소를 가리킬 수 있습니다.

### 4-3. 수동 확인

1. `data/VERIFY_CHECKLIST.md` 를 보며 네이버 지도/로드뷰에서 직접 확인
2. 확인한 값을 `data/initial-walks.json` 에 입력 (`lat`, `lng` 는 반드시 **둘 다**, `last_verified_at` 은 `YYYY-MM-DD`)
3. 반영:

   ```bash
   npm run validate:data
   npm run generate:seed
   ```

4. 생성된 `supabase/seed.sql` 을 SQL Editor 에 다시 붙여넣어 Run (기존 행은 갱신됩니다)

좌표가 입력된 스팟이 생기면 코스 상세의 **카카오맵**에 번호 핀과 동선(Polyline)이 나타납니다.

카카오맵을 쓰려면:

1. <https://developers.kakao.com> 에서 애플리케이션을 만들고 **JavaScript 키**를 복사합니다.
2. 같은 앱의 **플랫폼 > Web** 에 사이트 도메인을 등록합니다. (`http://localhost:3000`, 배포 도메인)
3. `.env.local` 에 `NEXT_PUBLIC_KAKAO_MAP_APP_KEY=복사한키` 를 넣고 개발 서버를 재시작합니다.

키를 넣지 않으면 에러 없이 지도 자리에 안내 문구가 표시됩니다. (Vercel 에서는 Environment Variables 에도 같은 이름으로 추가하세요.)

### 비공개 초안 미리보기

`is_published=false` 인 코스는 홈·sitemap 에 나오지 않습니다. 주소 뒤에 `?preview=true` 를 붙이면 로컬 JSON 의 초안 코스를 미리 볼 수 있습니다.
(예: `/ko?preview=true`, `/ko/walks/goblin-seoul?preview=true`) 미리보기 화면은 검색 엔진에 노출되지 않지만 **로그인 없이 누구나** 열 수 있으니, 민감한 내용은 넣지 마세요.

---

## 5. GitHub 푸시 & Vercel 배포

```bash
git init
git add .
git commit -m "feat: WalkHere MVP"
git branch -M main
git remote add origin https://github.com/<내-계정>/walkhere.git
git push -u origin main
```

(`.env.local` 은 `.gitignore` 에 포함되어 올라가지 않습니다.)

Vercel

1. <https://vercel.com/new> → GitHub 저장소 Import (Framework: Next.js 자동 감지)
2. **Environment Variables** 에 추가
   - `NEXT_PUBLIC_SITE_URL` = 배포 도메인 (예: `https://내도메인.vercel.app`)
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_KAKAO_MAP_APP_KEY` (카카오 개발자 콘솔 Web 플랫폼에 배포 도메인도 등록)
   - 어드민을 쓸 때만: `ADMIN_PASSWORD`, `SUPABASE_SERVICE_ROLE_KEY` (**Sensitive** 로 표시, `NEXT_PUBLIC_` 접두사 금지)
3. Deploy → 완료 후 `NEXT_PUBLIC_SITE_URL` 이 실제 도메인과 같은지 확인 (sitemap/hreflang/OG 가 이 값을 사용)
4. 확인: `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, 모바일 Chrome 에서 "홈 화면에 추가"

---

## 6. (선택) 새 코스 추가 — CLI

```bash
# .env.local 에 GEMINI_API_KEY 또는 OPENAI_API_KEY 추가 후
# scripts/raw-input.txt 를 조사 메모로 교체
npm run extract
```

자세한 내용은 `scripts/README.md` 참고. AI 초안은 반드시 검수 후 `is_published=true` 로 바꾸세요.

---

## 7. 어드민 페이지 (`/admin`)

회원가입 없이 비밀번호 하나로 보호되는 운영자 전용 화면입니다. 언어 prefix 가 없고(`/admin`), 검색 엔진·서비스 워커 캐시에서 제외됩니다.

1. `.env.local`(로컬) 또는 배포 환경변수에 추가합니다. 값은 브라우저로 나가지 않는 서버 전용입니다.

   ```env
   ADMIN_PASSWORD=열두글자_이상의_긴_무작위_비밀번호
   SUPABASE_SERVICE_ROLE_KEY=...   # Supabase > Project Settings > API > service_role
   NEXT_PUBLIC_SUPABASE_URL=...    # 이미 3번에서 설정함
   ```

2. 서버를 다시 시작하고 <http://localhost:3000/admin> 접속 → 비밀번호 로그인 (8시간 HTTP-only 쿠키 세션)
3. **현장 제보 탭**: 미처리 제보 목록에서
   - `승인 및 스팟 상태 반영` → 제보 유형(원형 유지·업종 변경·외부 관람만·세트 철거)에 맞춰 `spots.site_status` 를 바꾸고 `last_verified_at` 을 오늘(KST)로 기록, 제보는 `applied` / `resolved=true`
   - `반영 없이 확인 완료` / `기각` → 스팟은 건드리지 않고 제보만 처리 완료
   - 위치 오류·기타 유형은 상태값으로 자동 반영할 수 없어 `확인 완료`만 가능합니다 (데이터는 직접 수정).
4. **코스 요청 탭**: 최신순 목록, 처리 상태(새 요청 / 검토함 / 처리 완료)와 운영자 메모 저장
5. 환경변수가 비어 있으면 에러 대신 "어드민 환경변수 설정 안내" 화면이 나옵니다 (Supabase 없이 로컬 JSON 만 쓰는 개발 중에는 정상).

보안 메모

- 로그인 실패는 IP 별 5회/15분으로 제한되지만, 서버리스에서는 인스턴스별 보조 수단일 뿐입니다. 비밀번호를 길게 쓰세요.
- 상태를 바꾸는 요청은 같은 사이트 `Origin` 만 허용하고 쿠키는 `SameSite=Strict` 입니다.
- 어드민이 DB 에 반영한 상태는 `data/initial-walks.json` 에 자동으로 돌아가지 않습니다. 같은 값으로 JSON 도 고쳐야 다음 `seed.sql` 실행 때 덮어써지지 않습니다.

---

## 8. 월 1회 폐업·영업상태 자동 감시 (GitHub Actions)

`scripts/monitor-spots.ts` 가 `data/initial-walks.json` 의 공개 코스 스팟을 카카오 로컬 검색으로 다시 조회해서, **검색되지 않거나 이름이 크게 달라진 스팟**만 `monitor-report.md` 로 정리합니다. (데이터를 직접 고치지는 않습니다. 카카오 DB 에 원래 없는 곳은 항상 의심으로 잡히니 사람이 확인하세요.)

로컬 실행

```bash
npm run monitor:spots                 # .env.local 의 KAKAO_REST_API_KEY 사용, monitor-report.md 생성
npm run monitor:spots -- --all        # 비공개 초안 코스까지
npm run monitor:spots -- --no-webhook # 알림 없이 리포트만
```

자동 실행: `.github/workflows/monthly-spot-monitor.yml` (매월 1일 09:00 KST = `cron: '0 0 1 * *'` UTC, 수동 실행 가능)

1. GitHub 저장소 > **Settings > Secrets and variables > Actions > New repository secret** 에서 등록
   - `KAKAO_REST_API_KEY` (필수): 카카오 **REST API 키**
   - `MONITOR_WEBHOOK_URL` (선택): Discord(채널 설정 > 연동 > 웹후크) 또는 Slack Incoming Webhook 주소
2. **Actions** 탭 > *Monthly spot monitor* > **Run workflow** 로 한 번 수동 실행해 확인
3. 의심 스팟이 있으면 `spot-monitor` 라벨의 **GitHub Issue** 가 자동으로 만들어지고, 리포트는 실행 결과의 `monitor-report` 아티팩트로도 받을 수 있습니다.
4. 참고: 저장소에 60일 동안 활동이 없으면 GitHub 가 예약 실행을 멈출 수 있습니다. `package-lock.json` 을 커밋했다면 워크플로우의 `npm install` 을 `npm ci` 로 바꾸세요.

---

## 9. (v4.1) 수백 개 작품·수천 개 스팟 일괄 적재

### 9-0. 기존 DB 가 있다면 먼저
`supabase/migrations/001_init.sql` 을 SQL Editor 에서 **다시 한 번 Run** 하세요. 여러 번 실행해도 안전하며, `walks.data_tier` 컬럼과 `SPOT_COLLECTION` 형식 허용이 추가됩니다. (처음 설치라면 2번 절차 그대로면 됩니다.)

### 9-1. 공공데이터 CSV → 촬영지 모음 코스
1. 공공데이터포털(data.go.kr)에서 한국문화정보원 영상 촬영지 CSV 를 직접 내려받아 `data/raw/kcisa-locations.csv` 로 저장합니다. (git 에는 올라가지 않습니다)
2. 먼저 미리보기: `npm run import:kcisa -- --dry-run`
3. 문제가 없으면: `npm run import:kcisa`

- 인코딩은 UTF-8 / EUC-KR(CP949)을 자동 감지합니다. 구분자도 자동 감지합니다.
- 장르가 드라마·영화인 행만 가져오고, 작품마다 `SPOT_COLLECTION` + `PUBLIC_DATA` + `is_published: true` 코스 1개로 묶입니다.
- 컬럼 이름을 못 찾으면 어떤 헤더가 있는지 알려 줍니다. 그때는 `--map title=작품명,place=촬영지명,genre=콘텐츠유형` 처럼 직접 지정하세요. (키: title place genre roadAddress lotAddress lat lng year titleEn placeEn)
- 장르 컬럼이 아예 없는 파일은 `--media drama` 또는 `--media movie` 를 붙입니다.
- 출처를 남기려면 `--source-url https://www.data.go.kr/...` 를 붙이세요. 모든 스팟 `source_urls` 에 들어갑니다.
- **기존 `CURATED` 코스는 절대 덮어쓰지 않습니다.** 같은 작품에 검수 코스가 있으면 모음 코스를 만들지 않고 건너뜁니다. (`--include-curated-works` 로 해제)
- 다시 실행해도 같은 작품은 같은 id 로 교체되므로 중복이 쌓이지 않습니다. 저장 전 `data/initial-walks.json.bak` 백업이 남습니다.
- 좌표가 없는 스팟은 `npm run enrich:geo -- --include-public` 으로 채울 수 있습니다. (카카오 키 필요, 오매칭이 있을 수 있어 현장 확인 전에는 미검증 값입니다.)

### 9-2. 직접 만든 배치 JSON 병합
`data/batches/` 에 `initial-walks.json` 과 **같은 형식**(`{ "works": [...], "walks": [...] }`)의 파일을 여러 개 넣고:

```bash
npm run merge:batches -- --dry-run   # 미리보기
npm run merge:batches
```

- 파일 이름 순서대로 병합합니다. `_` 나 `.` 으로 시작하는 파일은 무시합니다.
- 형식이 틀린 파일이 하나라도 있으면 **아무것도 저장하지 않습니다.** 틀린 파일만 건너뛰려면 `--skip-invalid`.
- 같은 id/slug 의 `CURATED` 코스는 덮어쓰지 않습니다. `PUBLIC_DATA` 코스는 들어오는 쪽이 `CURATED` 일 때만 교체(승격)되고, `PUBLIC_DATA` 로 다시 교체하려면 `--replace-public`.
- 스팟 id 가 다른 코스와 겹치면 그 스팟만 건너뛰고, 순서(`order_index`) 중복은 자동으로 다시 매깁니다.

### 9-3. 검증 → seed → DB
```bash
npm run validate:data
npm run generate:seed
```
스팟이 1000개를 넘으면 `supabase/seed-spots/seed-spots-001.sql, 002 …` 로 나뉩니다. SQL Editor 에서 **`seed.sql` → `seed-spots-001.sql` → `002` …** 순서로 하나씩 Run 하세요. (한 번에 붙여넣기엔 너무 큽니다.)

### 9-4. 알아둘 점
- `PUBLIC_DATA` 코스는 화면에 "공공데이터 기반 · 현장 미검수" 배지가 붙고, 장면·촬영 팁은 `TODO_VERIFY` 라서 숨겨집니다. 내용이 얇은 자동 생성 페이지이므로 **검색 색인(sitemap) 노출 여부는 운영자가 판단**하세요.
- 홈은 20개씩 '더 보기', 지도 탭은 클러스터링을 유지한 채 필터 기준으로 마커를 갱신합니다. 목록 페이지에는 스팟 상세를 제외한 가벼운 데이터만 전달됩니다.
- `monitor:spots` 와 `enrich:geo` 는 기본으로 `PUBLIC_DATA` 를 건너뜁니다. 필요하면 `--include-public`.
- 검수한 코스를 `CURATED` 로 올리려면 배치 JSON 에 `data_tier: "CURATED"` 로 넣어 병합(승격)하세요. 공개 `CURATED` 는 ja/zh-tw 번역과 `source_urls` 가 필요합니다.

## 문제 해결

| 증상 | 해결 |
| --- | --- |
| 홈이 "데이터: 로컬 JSON" 으로만 나옴 | `.env.local` 값 오타/공백 확인, 서버 재시작. DB 가 비어 있으면 seed.sql 실행 |
| 터미널에 `Supabase 조회에 실패해…` 경고 | 001_init.sql 을 먼저 실행했는지, URL/anon 키가 맞는지 확인 (앱은 로컬 데이터로 계속 동작) |
| 제보 전송 실패 | `spot_reports` insert 정책이 적용됐는지 001_init.sql 재실행. 제보 spot 의 id 가 DB 에 있어야 함 |
| 지도가 안 보임 | 해당 코스의 `lat/lng` 가 모두 `null` 이면 정상. 한국 범위 밖 좌표는 무시됨. 지도 탭은 좌표가 있는 스팟만 핀으로 보여줍니다 |
| `/admin` 에 설정 안내만 나옴 | `ADMIN_PASSWORD`(12자 이상), `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 를 설정하고 서버를 재시작 |
| `/admin` 로그인이 계속 거부됨 | 비밀번호 오타, 또는 5회 실패로 15분 제한. 비밀번호를 바꾸면 기존 세션은 모두 로그아웃됩니다 |
| 감시 워크플로우가 실패함 | Secrets 의 `KAKAO_REST_API_KEY` 가 *REST API 키*인지, 카카오 앱에서 "카카오맵" 서비스가 켜져 있는지 확인 (HTTP 401/403) |
| `npm run extract` 오류 | API 키 설정, 모델명(`GEMINI_MODEL`/`OPENAI_MODEL`) 확인. `scripts/output/last-raw-response.json` 참고 |
