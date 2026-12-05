import { z } from 'zod';
import { locales } from './i18n';

/**
 * 도메인 스키마 (Zod). DB 컬럼명(snake_case)과 1:1 로 대응합니다.
 * - 확신할 수 없는 값은 null 또는 "TODO_VERIFY" 로 둡니다.
 */

export const TODO_VERIFY = 'TODO_VERIFY';

/**
 * 스팟 유형
 * - FILMING : 실제 촬영지
 * - STORY   : 작품 배경·이야기와 연결된 장소
 * - LANDMARK: 촬영지는 아니지만 동선상 함께 들르는 주변 명소
 */
export const SPOT_TYPES = ['FILMING', 'STORY', 'LANDMARK'] as const;
export const SITE_STATUSES = [
  'preserved', // 원형 유지
  'changed_business', // 업종 변경
  'exterior_only', // 외부 관람
  'set_removed', // 세트 철거
] as const;
export const REPORT_TYPES = [
  'preserved',
  'changed_business',
  'exterior_only',
  'set_removed',
  'wrong_location',
  'other',
] as const;
export const MEDIA_TYPES = ['drama', 'movie'] as const;
export const DIFFICULTIES = ['easy', 'moderate', 'hard'] as const;

/**
 * 코스 형식
 * - WALK            : 도보 코스
 * - TRANSIT_MINI    : 지하철+도보 (역 단위로 묶은 미니 코스)
 * - DRIVE_DAY_TRIP  : 차량 당일치기
 * - SPOT_COLLECTION : 촬영지 모음. 정해진 동선이 없으므로 지도에 핀만 표시하고 Polyline 을 긋지 않습니다.
 */
export const COURSE_FORMATS = ['WALK', 'TRANSIT_MINI', 'DRIVE_DAY_TRIP', 'SPOT_COLLECTION'] as const;

/**
 * 데이터 등급
 * - CURATED     : 사람이 직접 검수·작성한 코스 (기본값)
 * - PUBLIC_DATA : 공공데이터(예: 한국문화정보원 영상 촬영지 CSV)를 가공해 자동 생성한 코스. 현장 미검수.
 */
export const DATA_TIERS = ['CURATED', 'PUBLIC_DATA'] as const;

/** 휴무 요일 코드 (월요일 시작) */
export const DAY_CODES = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;

/**
 * 접근 가능 여부
 * - OPEN         : 일반 방문객이 자유롭게 접근 가능
 * - EXTERIOR_ONLY: 외관만 볼 수 있음 (내부 출입 불가)
 * - RESTRICTED   : 출입 제한 (사유지, 학교 등)
 * - UNKNOWN      : 미확인
 */
export const ACCESS_STATUSES = ['OPEN', 'EXTERIOR_ONLY', 'RESTRICTED', 'UNKNOWN'] as const;

export const SpotTypeSchema = z.enum(SPOT_TYPES);
export const SiteStatusSchema = z.enum(SITE_STATUSES);
export const ReportTypeSchema = z.enum(REPORT_TYPES);
export const CourseFormatSchema = z.enum(COURSE_FORMATS);
export const DataTierSchema = z.enum(DATA_TIERS);
export const DayCodeSchema = z.enum(DAY_CODES);
export const AccessStatusSchema = z.enum(ACCESS_STATUSES);

/**
 * 선택적 번역 필드 (일본어 *_ja, 번체 중국어 *_zh_tw).
 * 비어 있으면(null/미입력) 앱이 영어(en)로 폴백합니다. 번역하지 못한 값을 억지로 채우지 마세요.
 */
const OptionalTranslation = z.string().nullable().default(null);

export const WorkSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title_ko: z.string().min(1),
  title_en: z.string().min(1),
  title_ja: OptionalTranslation,
  title_zh_tw: OptionalTranslation,
  media_type: z.enum(MEDIA_TYPES),
  release_year: z.number().int().nullable(),
  description_ko: z.string().nullable(),
  description_en: z.string().nullable(),
  /** 카드/히어로 그라데이션용 대표색 (#rrggbb). 공식 스틸컷 대신 사용. null 이면 slug 해시로 자동 결정 */
  theme_color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .default(null),
});

export const SpotSchema = z.object({
  id: z.string().min(1),
  walk_id: z.string().min(1),
  order_index: z.number().int().min(1),
  name_ko: z.string().min(1),
  name_en: z.string().min(1),
  name_ja: OptionalTranslation,
  name_zh_tw: OptionalTranslation,
  /** 도로명 주소. 미확인이면 null 또는 "TODO_VERIFY" */
  address_ko: z.string().nullable(),
  address_en: z.string().nullable(),
  /** 검증된 값만 입력. 미확인이면 null */
  lat: z.number().min(-90).max(90).nullable(),
  lng: z.number().min(-180).max(180).nullable(),
  spot_type: SpotTypeSchema,
  site_status: SiteStatusSchema.nullable(),
  /** YYYY-MM-DD. 직접 확인한 날짜. 미확인이면 null */
  last_verified_at: z.string().nullable(),
  /** 장면 텍스트 묘사 (스틸컷 이미지는 사용하지 않음) */
  scene_ko: z.string().min(1),
  scene_en: z.string().min(1),
  scene_ja: OptionalTranslation,
  scene_zh_tw: OptionalTranslation,
  /** 장면 묘사·촬영지 여부를 사람이 검수했는지 */
  scene_verified: z.boolean(),
  photo_tip_ko: z.string().min(1),
  photo_tip_en: z.string().min(1),
  photo_tip_ja: OptionalTranslation,
  photo_tip_zh_tw: OptionalTranslation,
  /** 운영시간/휴무일 설명 문구. 미확인이면 null 또는 "TODO_VERIFY" */
  hours_info: z.string().nullable(),
  /** 입장료. 미확인이면 null 또는 "TODO_VERIFY" */
  admission_fee: z.string().nullable(),
  /**
   * 정기 휴무 요일. 예: ["MON"].
   * [] = 연중무휴로 확인됨, null = 휴무 정보 미확인 (연중무휴로 단정하지 않기 위해 구분)
   */
  closed_days: z.array(DayCodeSchema).nullable(),
  /** 값을 확인한 출처 URL 목록 */
  source_urls: z.array(z.string().url()),
  /** 접근 가능 여부. 미확인이면 UNKNOWN */
  access_status: AccessStatusSchema,
  /** 한국관광공사 TourAPI 장소 사진(공공누리 1유형, 출처표시). 없으면 생략 */
  photo_url: z.string().url().nullable().optional(),
  /** TourAPI contentid — 출처 링크용 */
  photo_cid: z.string().nullable().optional(),
});

export const WalkBaseSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  work_id: z.string().min(1),
  title_ko: z.string().min(1),
  title_en: z.string().min(1),
  title_ja: OptionalTranslation,
  title_zh_tw: OptionalTranslation,
  summary_ko: z.string().min(1),
  summary_en: z.string().min(1),
  summary_ja: OptionalTranslation,
  summary_zh_tw: OptionalTranslation,
  region_key: z.string().min(1),
  region_ko: z.string().min(1),
  region_en: z.string().min(1),
  region_ja: OptionalTranslation,
  region_zh_tw: OptionalTranslation,
  /** 예상 소요시간(분). 출처 없는 추정치는 넣지 않고 null */
  duration_min: z.number().int().positive().nullable(),
  distance_km: z.number().positive().nullable(),
  difficulty: z.enum(DIFFICULTIES).nullable(),
  transport_note_ko: z.string().nullable(),
  transport_note_en: z.string().nullable(),
  /** 코스 형식 (도보 / 지하철+도보 / 차량 당일치기 / 촬영지 모음) */
  course_format: CourseFormatSchema,
  /** 데이터 등급. 기존 데이터에는 이 필드가 없으므로 비어 있으면 CURATED 로 읽습니다. */
  data_tier: DataTierSchema.default('CURATED'),
  is_trending: z.boolean(),
  /** 검수 완료된 코스만 true. false 면 ?preview=true 로만 볼 수 있음 */
  is_published: z.boolean(),
});

/** Supabase 에서 walks + spots(*) 를 한 번에 가져올 때의 행 형태 */
export const WalkRowSchema = WalkBaseSchema.extend({
  spots: z.array(SpotSchema),
});

export const LocalDataSchema = z.object({
  works: z.array(WorkSchema),
  walks: z.array(WalkRowSchema),
});

export type Work = z.infer<typeof WorkSchema>;
export type Spot = z.infer<typeof SpotSchema>;
export type SpotType = z.infer<typeof SpotTypeSchema>;
export type SiteStatus = z.infer<typeof SiteStatusSchema>;
export type ReportType = z.infer<typeof ReportTypeSchema>;
export type CourseFormat = z.infer<typeof CourseFormatSchema>;
export type DataTier = z.infer<typeof DataTierSchema>;
export type DayCode = z.infer<typeof DayCodeSchema>;
export type AccessStatus = z.infer<typeof AccessStatusSchema>;
export type WalkRow = z.infer<typeof WalkRowSchema>;
export type LocalData = z.infer<typeof LocalDataSchema>;

/** 화면에서 쓰는 형태: Walk + Work + 정렬된 Spots */
export type WalkWithRelations = WalkRow & { work: Work };

/** 현장 상태 제보 입력 (클라이언트에서 검증 후 spot_reports 에 insert) */
export const ReportInputSchema = z
  .object({
    spot_id: z.string().min(1),
    report_type: ReportTypeSchema,
    message: z.string().max(1000),
  })
  .refine((v) => v.report_type !== 'other' || v.message.trim().length >= 5, {
    message: 'message_required_for_other',
    path: ['message'],
  });

export type ReportInput = z.infer<typeof ReportInputSchema>;

/**
 * CLI(scripts/extract-walk.ts)가 LLM 에게 요구하는 초안 형태.
 * id / work_id / walk_id 는 스크립트가 직접 부여합니다.
 */
const SpotDraftSchema = SpotSchema.omit({ id: true, walk_id: true });
const WorkDraftSchema = WorkSchema.omit({ id: true });
const WalkDraftBaseSchema = WalkBaseSchema.omit({ id: true, work_id: true });

export const WalkDraftSchema = z.object({
  work: WorkDraftSchema,
  walk: WalkDraftBaseSchema.extend({ spots: z.array(SpotDraftSchema).min(1) }),
});

export type WalkDraft = z.infer<typeof WalkDraftSchema>;

/** 코스 제작 요청 입력 (검색 결과가 없을 때 열리는 요청 모달) */
export const WalkRequestInputSchema = z.object({
  work_title: z.string().trim().min(1).max(100),
  region: z.string().trim().max(100),
  note: z.string().trim().max(500),
  lang: z.enum(locales),
});

export type WalkRequestInput = z.infer<typeof WalkRequestInputSchema>;
