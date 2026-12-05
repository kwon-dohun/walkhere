import { getValidCoords } from './geo';
import { field, type Locale } from './i18n';
import type { CourseFormat, DayCode, WalkWithRelations } from './schema';
import { getThemeStops } from './theme';

/** 통합 지도(GlobalMapView)에 넘기는 스팟 한 개. 서버에서 언어별 문구까지 미리 골라 클라이언트로 보냅니다. */
export interface MapSpot {
  id: string;
  /** 코스 안에서의 순서 번호 */
  order: number;
  name: string;
  workTitle: string;
  walkSlug: string;
  courseFormat: CourseFormat;
  lat: number;
  lng: number;
  closedDays: DayCode[] | null;
  /** 핀 색 (작품 대표색, #rrggbb) */
  color: string;
  /** 공공데이터 기반(현장 미검수) 코스의 스팟이면 true — 미니 카드에 안내 배지를 붙입니다 */
  publicData: boolean;
}

/**
 * 코스 목록에서 "유효 좌표가 있는 스팟"만 골라 지도용 데이터로 바꿉니다.
 * 좌표가 null 이거나 한국 범위를 벗어난 스팟은 제외합니다 (추측해서 채우지 않음).
 * 어떤 코스를 넘길지(공개만 / 미리보기 포함)는 호출한 쪽이 getWalks(preview) 로 정합니다.
 */
export function buildMapSpots(walks: WalkWithRelations[], lang: Locale): MapSpot[] {
  const result: MapSpot[] = [];
  for (const walk of walks) {
    const workTitle = field(lang, walk.work, 'title');
    const color = getThemeStops(walk.work.theme_color, walk.slug)[0];
    for (const spot of walk.spots) {
      const coords = getValidCoords(spot);
      if (!coords) continue;
      result.push({
        id: spot.id,
        order: spot.order_index,
        name: field(lang, spot, 'name'),
        workTitle,
        walkSlug: walk.slug,
        courseFormat: walk.course_format,
        lat: coords.lat,
        lng: coords.lng,
        closedDays: spot.closed_days,
        color,
        publicData: walk.data_tier === 'PUBLIC_DATA',
      });
    }
  }
  return result;
}
