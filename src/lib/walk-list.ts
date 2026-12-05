import { toPins, type Pin } from './pins';
import type { Spot, Work, WalkWithRelations } from './schema';

/**
 * 목록 화면(홈·검색·저장함)이 쓰는 가벼운 코스 형태.
 *
 * 코스가 수백 개, 스팟이 수천 개로 늘어나면 목록 화면이 쓰지 않는 필드(요약·교통 안내·작품 설명·스팟 id·이름 등)까지
 * 클라이언트로 보내는 것이 가장 큰 부담이 됩니다. 목록 카드는 코스 제목·지역·형식·작품 표지 정보와
 * 스팟 개수·검수 수준 판정만 쓰므로, 서버에서 그 필드들만 골라 전달합니다. (코스 상세는 전체 데이터를 그대로 받습니다)
 * 스팟 이름은 검색 색인에만 필요해서 검색 화면에서만 포함합니다 (`withSpotNames`).
 */
export type ListSpot = Pick<Spot, 'spot_type' | 'scene_verified'> &
  Partial<Pick<Spot, 'name_ko' | 'name_en' | 'name_ja' | 'name_zh_tw'>>;

export type ListWork = Pick<
  Work,
  'title_ko' | 'title_en' | 'title_ja' | 'title_zh_tw' | 'release_year' | 'media_type' | 'theme_color'
>;

export type WalkListItem = Pick<
  WalkWithRelations,
  | 'id'
  | 'slug'
  | 'data_tier'
  | 'course_format'
  | 'is_trending'
  | 'is_published'
  | 'duration_min'
  | 'title_ko'
  | 'title_en'
  | 'title_ja'
  | 'title_zh_tw'
  | 'region_key'
  | 'region_ko'
  | 'region_en'
  | 'region_ja'
  | 'region_zh_tw'
> & { work: ListWork; spots: ListSpot[]; pins: Pin[]; photo: string | null };

export function toListItem(walk: WalkWithRelations, withSpotNames = false): WalkListItem {
  return {
    id: walk.id,
    slug: walk.slug,
    data_tier: walk.data_tier,
    course_format: walk.course_format,
    is_trending: walk.is_trending,
    is_published: walk.is_published,
    duration_min: walk.duration_min,
    title_ko: walk.title_ko,
    title_en: walk.title_en,
    title_ja: walk.title_ja,
    title_zh_tw: walk.title_zh_tw,
    region_key: walk.region_key,
    region_ko: walk.region_ko,
    region_en: walk.region_en,
    region_ja: walk.region_ja,
    region_zh_tw: walk.region_zh_tw,
    work: {
      title_ko: walk.work.title_ko,
      title_en: walk.work.title_en,
      title_ja: walk.work.title_ja,
      title_zh_tw: walk.work.title_zh_tw,
      release_year: walk.work.release_year,
      media_type: walk.work.media_type,
      theme_color: walk.work.theme_color,
    },
    pins: toPins(walk.spots),
    photo: walk.spots.find((spot) => spot.photo_url)?.photo_url ?? null,
    spots: walk.spots.map((spot) =>
      withSpotNames
        ? {
            spot_type: spot.spot_type,
            scene_verified: spot.scene_verified,
            name_ko: spot.name_ko,
            name_en: spot.name_en,
            name_ja: spot.name_ja,
            name_zh_tw: spot.name_zh_tw,
          }
        : { spot_type: spot.spot_type, scene_verified: spot.scene_verified },
    ),
  };
}
