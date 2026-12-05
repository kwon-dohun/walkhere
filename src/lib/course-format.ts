import type { Dict } from './i18n';
import type { CourseFormat } from './schema';

/** 코스 형식 이름 (도보 코스 / 지하철+도보 / 차량 당일치기 / 촬영지 모음) */
export function courseFormatLabel(t: Dict, format: CourseFormat): string {
  switch (format) {
    case 'TRANSIT_MINI':
      return t.courseFormatTransit;
    case 'DRIVE_DAY_TRIP':
      return t.courseFormatDrive;
    case 'SPOT_COLLECTION':
      return t.courseFormatCollection;
    default:
      return t.courseFormatWalk;
  }
}

/**
 * 스팟을 순서대로 이어 걷는 "동선"이 있는 코스인지.
 * 촬영지 모음(SPOT_COLLECTION)은 순서가 없으므로 지도에 핀만 표시하고 Polyline 을 긋지 않으며,
 * 타임라인의 세로 연결선도 그리지 않습니다.
 */
export function hasRoute(format: CourseFormat): boolean {
  return format !== 'SPOT_COLLECTION';
}
