import type { Spot, WalkWithRelations } from './schema';

/**
 * 목록 화면(홈·검색·저장함)이 쓰는 가벼운 코스 형태.
 *
 * 코스가 수백 개, 스팟이 수천 개로 늘어나면 모든 스팟의 장면 설명·사진 팁·주소까지 클라이언트로 보내는 것이
 * 가장 큰 부담이 됩니다. 목록 카드에는 스팟 개수, 검수 수준 판정, 검색 색인용 이름만 필요하므로
 * 서버에서 스팟을 이 필드들로만 줄여서 전달합니다. (코스 상세는 전체 스팟을 그대로 받습니다)
 */
export type ListSpot = Pick<Spot, 'id' | 'spot_type' | 'scene_verified' | 'name_ko' | 'name_en' | 'name_ja' | 'name_zh_tw'>;

export type WalkListItem = Omit<WalkWithRelations, 'spots'> & { spots: ListSpot[] };

export function toListItem(walk: WalkWithRelations): WalkListItem {
  return {
    ...walk,
    spots: walk.spots.map((spot) => ({
      id: spot.id,
      spot_type: spot.spot_type,
      scene_verified: spot.scene_verified,
      name_ko: spot.name_ko,
      name_en: spot.name_en,
      name_ja: spot.name_ja,
      name_zh_tw: spot.name_zh_tw,
    })),
  };
}
