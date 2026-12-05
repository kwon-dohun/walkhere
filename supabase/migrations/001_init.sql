-- ============================================================
-- WalkHere MVP - 001_init.sql
-- Supabase SQL Editor 에 통째로 붙여넣고 Run 하세요. (seed.sql 보다 먼저!)
-- 여러 번 실행해도 안전하도록 IF NOT EXISTS / DROP ... IF EXISTS 를 사용합니다.
-- 이미 이전 버전(001_init.sql)을 실행한 DB 라면, 이 파일을 그대로 다시 실행하면
-- 4번 섹션("기존 DB 업그레이드")이 새 컬럼과 제약 조건을 추가합니다.
-- ============================================================

-- ------------------------------------------------------------
-- 1. 테이블
-- ------------------------------------------------------------

-- 작품 (영화/드라마)
create table if not exists public.works (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique,
  title_ko       text not null,
  title_en       text not null,
  title_ja       text,
  title_zh_tw    text,
  media_type     text not null check (media_type in ('drama', 'movie')),
  release_year   integer check (release_year is null or release_year between 1900 and 2100),
  description_ko text,
  description_en text,
  theme_color    text check (theme_color is null or theme_color ~ '^#[0-9a-fA-F]{6}$'),
  created_at     timestamptz not null default now()
);

-- 코스
--   course_format : WALK(도보) / TRANSIT_MINI(지하철+도보) / DRIVE_DAY_TRIP(차량 당일치기) / SPOT_COLLECTION(촬영지 모음, 핀만 표시)
--   data_tier     : CURATED(사람이 검수, 기본값) / PUBLIC_DATA(공공데이터 기반 자동 생성, 현장 미검수)
--   is_published  : 검수 완료된 코스만 true. 기본값 false (공개 전 반드시 사람이 검수)
--                   단, PUBLIC_DATA 코스는 "현장 미검수" 배지를 달고 공개합니다.
create table if not exists public.walks (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique,
  work_id           uuid not null references public.works (id) on delete cascade,
  title_ko          text not null,
  title_en          text not null,
  title_ja          text,
  title_zh_tw       text,
  summary_ko        text not null,
  summary_en        text not null,
  summary_ja        text,
  summary_zh_tw     text,
  region_key        text not null,
  region_ko         text not null,
  region_en         text not null,
  region_ja         text,
  region_zh_tw      text,
  duration_min      integer check (duration_min is null or duration_min > 0),
  distance_km       double precision check (distance_km is null or distance_km > 0),
  difficulty        text check (difficulty is null or difficulty in ('easy', 'moderate', 'hard')),
  transport_note_ko text,
  transport_note_en text,
  course_format     text not null default 'WALK',
  data_tier         text not null default 'CURATED',
  is_trending       boolean not null default false,
  is_published      boolean not null default false,
  created_at        timestamptz not null default now(),
  constraint walks_course_format_check
    check (course_format in ('WALK', 'TRANSIT_MINI', 'DRIVE_DAY_TRIP', 'SPOT_COLLECTION')),
  constraint walks_data_tier_check
    check (data_tier in ('CURATED', 'PUBLIC_DATA'))
);

-- 스팟 (코스 내 장소)
--   spot_type     : FILMING(촬영지) / STORY(작품 배경) / LANDMARK(동선상 주변 명소)
--   closed_days   : 정기 휴무 요일 배열. '{MON}' = 월요일 휴무, '{}' = 연중무휴 확인됨, NULL = 미확인
--   source_urls   : 값을 확인한 출처 URL 배열
--   access_status : OPEN / EXTERIOR_ONLY / RESTRICTED / UNKNOWN
create table if not exists public.spots (
  id               uuid primary key default gen_random_uuid(),
  walk_id          uuid not null references public.walks (id) on delete cascade,
  order_index      integer not null check (order_index >= 1),
  name_ko          text not null,
  name_en          text not null,
  name_ja          text,
  name_zh_tw       text,
  address_ko       text,                       -- 도로명 주소. 미확인: NULL 또는 'TODO_VERIFY'
  address_en       text,
  lat              double precision check (lat is null or lat between -90 and 90),   -- 미확인: NULL
  lng              double precision check (lng is null or lng between -180 and 180), -- 미확인: NULL
  spot_type        text not null,
  site_status      text check (site_status is null or site_status in
                     ('preserved', 'changed_business', 'exterior_only', 'set_removed')),
  last_verified_at date,
  scene_ko         text not null,
  scene_en         text not null,
  scene_ja         text,
  scene_zh_tw      text,
  scene_verified   boolean not null default false,
  photo_tip_ko     text not null,
  photo_tip_en     text not null,
  photo_tip_ja     text,
  photo_tip_zh_tw  text,
  hours_info       text,                       -- 미확인: NULL 또는 'TODO_VERIFY'
  admission_fee    text,                       -- 미확인: NULL 또는 'TODO_VERIFY'
  closed_days      text[],
  source_urls      text[] not null default '{}',
  access_status    text not null default 'UNKNOWN',
  created_at       timestamptz not null default now(),
  constraint spots_order_unique unique (walk_id, order_index),
  constraint spots_lat_lng_pair check ((lat is null) = (lng is null)),
  constraint spots_spot_type_check
    check (spot_type in ('FILMING', 'STORY', 'LANDMARK')),
  constraint spots_closed_days_check
    check (closed_days is null or closed_days <@ array['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']::text[]),
  constraint spots_access_status_check
    check (access_status in ('OPEN', 'EXTERIOR_ONLY', 'RESTRICTED', 'UNKNOWN'))
);

-- 현장 상태 제보 (익명 insert 허용, 조회 불가)
create table if not exists public.spot_reports (
  id          uuid primary key default gen_random_uuid(),
  spot_id     uuid not null references public.spots (id) on delete cascade,
  report_type text not null check (report_type in
                ('preserved', 'changed_business', 'exterior_only', 'set_removed', 'wrong_location', 'other')),
  message     text check (message is null or char_length(message) <= 1000),
  status      text not null default 'pending' check (status in ('pending', 'reviewed', 'applied', 'dismissed')),
  resolved    boolean not null default false,   -- 어드민이 처리(반영/기각)를 마치면 true
  created_at  timestamptz not null default now()
);

-- 코스 제작 요청 (익명 insert 허용, 조회는 service_role 만)
create table if not exists public.walk_requests (
  id          uuid primary key default gen_random_uuid(),
  work_title  text not null check (char_length(btrim(work_title)) between 1 and 100),
  region      text check (region is null or char_length(region) <= 100),
  note        text check (note is null or char_length(note) <= 500),
  lang        text not null default 'ko' check (lang in ('ko', 'en', 'ja', 'zh-tw')),
  status      text not null default 'NEW' check (status in ('NEW', 'REVIEWED', 'DONE')),
  admin_note  text check (admin_note is null or char_length(admin_note) <= 1000),  -- 어드민 메모 (service_role 만 기록)
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 2. 인덱스
-- ------------------------------------------------------------
create index if not exists idx_walks_work_id        on public.walks (work_id);
create index if not exists idx_walks_region_key     on public.walks (region_key);
create index if not exists idx_walks_published      on public.walks (is_published);
create index if not exists idx_walks_trending       on public.walks (is_trending) where is_trending = true;
-- (data_tier 인덱스는 컬럼이 확실히 있는 4번 섹션에서 만듭니다)
create index if not exists idx_spots_walk_order     on public.spots (walk_id, order_index);
create index if not exists idx_spots_type           on public.spots (spot_type);
create index if not exists idx_spot_reports_spot_id on public.spot_reports (spot_id);
create index if not exists idx_spot_reports_status  on public.spot_reports (status, created_at desc);
create index if not exists idx_walk_requests_created on public.walk_requests (created_at desc);
-- (resolved / status 컬럼 인덱스와 최종 insert 정책은 파일 맨 아래 v4 구간에서, 컬럼이 확실히 있는 상태로 만듭니다)

-- ------------------------------------------------------------
-- 3. Row Level Security
--    - works / walks / spots : 누구나 읽기 (walks 는 공개된 것만, spots 는 공개된 walk 의 것만)
--    - spot_reports          : 누구나 insert (pending 상태만). 조회/수정/삭제는 대시보드(service role)에서만
--    - 비공개(is_published=false) 코스는 anon 이 DB 에서 읽을 수 없습니다.
--      웹앱의 ?preview=true 미리보기는 로컬 JSON(data/initial-walks.json)의 초안을 사용합니다.
-- ------------------------------------------------------------
alter table public.works        enable row level security;
alter table public.walks        enable row level security;
alter table public.spots        enable row level security;
alter table public.spot_reports enable row level security;
alter table public.walk_requests enable row level security;

drop policy if exists "works_public_read" on public.works;
create policy "works_public_read"
  on public.works for select
  to anon, authenticated
  using (true);

drop policy if exists "walks_public_read" on public.walks;
create policy "walks_public_read"
  on public.walks for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "spots_public_read" on public.spots;
create policy "spots_public_read"
  on public.spots for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.walks w
      where w.id = spots.walk_id and w.is_published = true
    )
  );

drop policy if exists "spot_reports_public_insert" on public.spot_reports;
create policy "spot_reports_public_insert"
  on public.spot_reports for insert
  to anon, authenticated
  with check (
    status = 'pending'
    and (message is null or char_length(message) <= 1000)
  );

--    - walk_requests         : 누구나 insert (길이 제한 검증). select/update/delete 정책이 없으므로
--                              anon/authenticated 는 읽을 수 없고, service_role(대시보드/서버)만 조회 가능
drop policy if exists "walk_requests_public_insert" on public.walk_requests;
create policy "walk_requests_public_insert"
  on public.walk_requests for insert
  to anon, authenticated
  with check (
    char_length(btrim(work_title)) between 1 and 100
    and (region is null or char_length(region) <= 100)
    and (note is null or char_length(note) <= 500)
    and lang in ('ko', 'en', 'ja', 'zh-tw')
  );

-- 참고: walk_requests 도 select 정책이 없으므로 insert 뒤에 .select() 를 체이닝하면 안 됩니다.
-- 참고: spot_reports 에는 select 정책을 만들지 않았으므로 anon 은 제보 내용을 읽을 수 없습니다.
--       (클라이언트에서 insert 할 때 .select() 를 체이닝하지 마세요.)

-- ------------------------------------------------------------
-- 4. 기존 DB 업그레이드 (새 DB 에서는 아무 일도 하지 않음 / 여러 번 실행해도 안전)
--    - 이전 버전에서 만든 테이블에 새 컬럼·제약 조건을 추가합니다.
--    - is_published 기본값을 false 로 바꿉니다. (이미 저장된 행의 값은 바꾸지 않습니다!)
-- ------------------------------------------------------------
alter table public.works add column if not exists theme_color text;

-- v4: 일본어(ja) / 번체 중국어(zh_tw) 번역 컬럼. 비어 있으면 앱이 영어(en)로 자동 폴백합니다.
alter table public.works add column if not exists title_ja       text;
alter table public.works add column if not exists title_zh_tw    text;
alter table public.walks add column if not exists title_ja       text;
alter table public.walks add column if not exists title_zh_tw    text;
alter table public.walks add column if not exists summary_ja     text;
alter table public.walks add column if not exists summary_zh_tw  text;
alter table public.walks add column if not exists region_ja      text;
alter table public.walks add column if not exists region_zh_tw   text;
alter table public.spots add column if not exists name_ja        text;
alter table public.spots add column if not exists name_zh_tw     text;
alter table public.spots add column if not exists scene_ja       text;
alter table public.spots add column if not exists scene_zh_tw    text;
alter table public.spots add column if not exists photo_tip_ja   text;
alter table public.spots add column if not exists photo_tip_zh_tw text;

-- v4: walk_requests.lang 이 ja / zh-tw 도 허용하도록 제약 조건 교체 (기존 DB 업그레이드)
alter table public.walk_requests drop constraint if exists walk_requests_lang_check;
alter table public.walk_requests add constraint walk_requests_lang_check
  check (lang in ('ko', 'en', 'ja', 'zh-tw'));
alter table public.walks add column if not exists course_format text not null default 'WALK';
alter table public.walks alter column is_published set default false;

-- v4.1: SPOT_COLLECTION(촬영지 모음) 형식을 허용하도록 제약 조건 교체
alter table public.walks drop constraint if exists walks_course_format_check;
alter table public.walks add constraint walks_course_format_check
  check (course_format in ('WALK', 'TRANSIT_MINI', 'DRIVE_DAY_TRIP', 'SPOT_COLLECTION'));

-- v4.1: 데이터 등급. 기존 행은 모두 CURATED(사람이 검수한 코스)로 채워집니다.
alter table public.walks add column if not exists data_tier text not null default 'CURATED';
alter table public.walks drop constraint if exists walks_data_tier_check;
alter table public.walks add constraint walks_data_tier_check
  check (data_tier in ('CURATED', 'PUBLIC_DATA'));
create index if not exists idx_walks_data_tier on public.walks (data_tier);

alter table public.spots add column if not exists closed_days   text[];
alter table public.spots add column if not exists source_urls   text[] not null default '{}';
alter table public.spots add column if not exists access_status text not null default 'UNKNOWN';

-- 이전 버전의 spot_type 인라인 check(자동 이름) 를 교체해 LANDMARK 를 허용합니다.
alter table public.spots drop constraint if exists spots_spot_type_check;
alter table public.spots add constraint spots_spot_type_check
  check (spot_type in ('FILMING', 'STORY', 'LANDMARK'));

alter table public.spots drop constraint if exists spots_closed_days_check;
alter table public.spots add constraint spots_closed_days_check
  check (closed_days is null or closed_days <@ array['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']::text[]);

alter table public.spots drop constraint if exists spots_access_status_check;
alter table public.spots add constraint spots_access_status_check
  check (access_status in ('OPEN', 'EXTERIOR_ONLY', 'RESTRICTED', 'UNKNOWN'));

-- v4 어드민: 제보 처리 여부(resolved) / 코스 요청 처리 상태(status) + 메모(admin_note)
--   어드민 페이지(/admin)는 서버에서 service_role 키로만 이 컬럼들을 읽고 씁니다. (익명 사용자는 읽기·수정 불가)
alter table public.spot_reports add column if not exists resolved boolean not null default false;
alter table public.walk_requests add column if not exists status text not null default 'NEW';
alter table public.walk_requests add column if not exists admin_note text;

alter table public.walk_requests drop constraint if exists walk_requests_status_check;
alter table public.walk_requests add constraint walk_requests_status_check
  check (status in ('NEW', 'REVIEWED', 'DONE'));
alter table public.walk_requests drop constraint if exists walk_requests_admin_note_check;
alter table public.walk_requests add constraint walk_requests_admin_note_check
  check (admin_note is null or char_length(admin_note) <= 1000);

create index if not exists idx_spot_reports_resolved on public.spot_reports (resolved, created_at desc);
create index if not exists idx_walk_requests_status  on public.walk_requests (status, created_at desc);

-- 이미 처리된 이전 제보(applied / dismissed)는 resolved = true 로 맞춥니다. (여러 번 실행해도 안전)
update public.spot_reports set resolved = true where status in ('applied', 'dismissed') and resolved = false;

-- 익명 insert 정책을 새 컬럼까지 포함해 다시 만듭니다 (익명으로 resolved=true / status!='NEW' 를 넣을 수 없게).
drop policy if exists "spot_reports_public_insert" on public.spot_reports;
create policy "spot_reports_public_insert"
  on public.spot_reports for insert
  to anon, authenticated
  with check (
    status = 'pending'
    and resolved = false
    and (message is null or char_length(message) <= 1000)
  );

drop policy if exists "walk_requests_public_insert" on public.walk_requests;
create policy "walk_requests_public_insert"
  on public.walk_requests for insert
  to anon, authenticated
  with check (
    char_length(btrim(work_title)) between 1 and 100
    and (region is null or char_length(region) <= 100)
    and (note is null or char_length(note) <= 500)
    and lang in ('ko', 'en', 'ja', 'zh-tw')
    and status = 'NEW'
    and admin_note is null
  );
