import { getValidCoords, isMissing } from './geo';

export interface MapLinkInput {
  /** 한국어 장소명 (검색어의 기본값) */
  name: string;
  /** 도로명 주소. 미확인(null/TODO_VERIFY)이면 무시 */
  address?: string | null;
  /** 지역 힌트 (예: "전북 전주"). 주소가 없을 때 검색 정확도를 높이는 용도 */
  regionHint?: string | null;
  lat?: number | null;
  lng?: number | null;
}

export interface MapLinks {
  naver: string;
  kakao: string;
  google: string;
}

/** 검색어: 주소가 있으면 "장소명 주소", 없으면 "지역 장소명" */
export function buildSearchQuery(input: MapLinkInput): string {
  const parts: string[] = [];
  if (!isMissing(input.address ?? null)) {
    parts.push(input.name, (input.address as string).trim());
  } else {
    if (!isMissing(input.regionHint ?? null)) parts.push((input.regionHint as string).trim());
    parts.push(input.name);
  }
  return parts.join(' ');
}

/**
 * 네이버지도 / 카카오맵 / 구글맵 원클릭 길찾기 링크 생성.
 * - 검증된 좌표가 있으면 좌표 기반 링크 (카카오·구글)
 * - 없으면 장소명(+주소/지역) 검색 링크
 * - 네이버는 좌표 딥링크 규격이 불확실하므로 항상 검색 링크를 사용합니다.
 */
export function buildMapLinks(input: MapLinkInput): MapLinks {
  const query = buildSearchQuery(input);
  const encodedQuery = encodeURIComponent(query);
  const coords = getValidCoords({ lat: input.lat ?? null, lng: input.lng ?? null });

  const naver = `https://map.naver.com/p/search/${encodedQuery}`;

  const kakao = coords
    ? `https://map.kakao.com/link/to/${encodeURIComponent(input.name)},${coords.lat},${coords.lng}`
    : `https://map.kakao.com/link/search/${encodedQuery}`;

  const google = coords
    ? `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}&travelmode=walking`
    : `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`;

  return { naver, kakao, google };
}
