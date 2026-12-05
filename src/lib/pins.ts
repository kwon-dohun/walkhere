/** 카드 표지의 한반도 지도에 찍는 점 [lat, lng] */
export type Pin = [number, number];

const MAX_PINS = 8;

/**
 * 스팟 좌표를 카드 표지용 점으로 줄입니다. 목록 화면 페이로드를 키우지 않도록
 * 소수점 둘째 자리로 줄이고, 카드에서 겹쳐 보일 만큼 가까운 점은 하나로 합칩니다.
 * 한국 밖이거나 좌표가 없는 스팟은 건너뜁니다.
 */
export function toPins(spots: ReadonlyArray<{ lat: number | null; lng: number | null }>): Pin[] {
  const seen = new Set<string>();
  const pins: Pin[] = [];
  for (const { lat, lng } of spots) {
    if (typeof lat !== 'number' || typeof lng !== 'number') continue;
    if (lat < 33 || lat > 38.7 || lng < 125.9 || lng > 129.7) continue;
    const key = `${Math.round(lat / 0.1)},${Math.round(lng / 0.1)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    pins.push([+lat.toFixed(2), +lng.toFixed(2)]);
    if (pins.length === MAX_PINS) break;
  }
  return pins;
}
