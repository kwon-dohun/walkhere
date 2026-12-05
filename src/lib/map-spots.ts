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

/** 코스 단위로 한 번만 보내는 값. 핀마다 반복해서 보내면 스팟 수천 개에서 페이지가 수 MB 가 됩니다. */
export interface MapWalk {
  slug: string;
  workTitle: string;
  courseFormat: CourseFormat;
  color: string;
  publicData: boolean;
}

/** 서버 -> 클라이언트로 보내는 압축 핀: [MapWalk 인덱스, 코스 안 순서, 이름, 위도, 경도, 휴무 요일] */
export type MapPin = [number, number, string, number, number, DayCode[] | null];

export interface MapData {
  walks: MapWalk[];
  pins: MapPin[];
}

/** 소수점 6자리(약 0.1m)까지만 보냅니다. 지도 핀에는 충분합니다. */
const round6 = (n: number): number => Math.round(n * 1e6) / 1e6;

/**
 * 코스 목록에서 "유효 좌표가 있는 스팟"만 골라 지도용 압축 데이터로 바꿉니다.
 * 좌표가 null 이거나 한국 범위를 벗어난 스팟은 제외합니다 (추측해서 채우지 않음).
 * 어떤 코스를 넘길지(공개만 / 미리보기 포함)는 호출한 쪽이 getWalks(preview) 로 정합니다.
 */
export function buildMapData(walks: WalkWithRelations[], lang: Locale): MapData {
  const mapWalks: MapWalk[] = [];
  const pins: MapPin[] = [];
  for (const walk of walks) {
    let walkIndex = -1;
    for (const spot of walk.spots) {
      const coords = getValidCoords(spot);
      if (!coords) continue;
      if (walkIndex === -1) {
        walkIndex = mapWalks.length;
        mapWalks.push({
          slug: walk.slug,
          workTitle: field(lang, walk.work, 'title'),
          courseFormat: walk.course_format,
          color: getThemeStops(walk.work.theme_color, walk.slug)[0],
          publicData: walk.data_tier === 'PUBLIC_DATA',
        });
      }
      pins.push([walkIndex, spot.order_index, field(lang, spot, 'name'), round6(coords.lat), round6(coords.lng), spot.closed_days]);
    }
  }
  return { walks: mapWalks, pins };
}

/** 압축 데이터를 지도 컴포넌트가 쓰는 MapSpot 으로 펼칩니다 (id 는 핀 순번). */
export function expandMapSpots({ walks, pins }: MapData): MapSpot[] {
  return pins.map(([walkIndex, order, name, lat, lng, closedDays], index) => {
    const walk = walks[walkIndex];
    return {
      id: String(index),
      order,
      name,
      workTitle: walk.workTitle,
      walkSlug: walk.slug,
      courseFormat: walk.courseFormat,
      lat,
      lng,
      closedDays,
      color: walk.color,
      publicData: walk.publicData,
    };
  });
}
