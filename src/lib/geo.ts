import { TODO_VERIFY, type Spot } from './schema';

/** 대한민국 대략적 범위 (오입력 방지용 sanity check) */
const KR_LAT_MIN = 32.5;
const KR_LAT_MAX = 39.5;
const KR_LNG_MIN = 124;
const KR_LNG_MAX = 132;

export interface ValidCoords {
  lat: number;
  lng: number;
}

/** 위경도가 둘 다 있고 한국 범위 안일 때만 true */
export function hasValidCoords(spot: Pick<Spot, 'lat' | 'lng'>): boolean {
  const { lat, lng } = spot;
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return lat >= KR_LAT_MIN && lat <= KR_LAT_MAX && lng >= KR_LNG_MIN && lng <= KR_LNG_MAX;
}

export function getValidCoords(spot: Pick<Spot, 'lat' | 'lng'>): ValidCoords | null {
  if (!hasValidCoords(spot)) return null;
  return { lat: spot.lat as number, lng: spot.lng as number };
}

/** null / 빈 문자열 / "TODO_VERIFY" 는 "값 없음"으로 취급 */
export function isMissing(value: string | null | undefined): boolean {
  if (value === null || value === undefined) return true;
  const trimmed = value.trim();
  return trimmed === '' || trimmed === TODO_VERIFY;
}

/** 두 좌표 사이의 직선 거리(km). 하버사인 공식 */
export function distanceKm(a: ValidCoords, b: ValidCoords): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(h)));
}
