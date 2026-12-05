import { field, type Locale } from './i18n';
import type { Spot, WalkWithRelations } from './schema';

export type VerificationLevel = 'verified' | 'partial' | 'unverified';

/**
 * 장면 검수 수준.
 * 주변 명소(LANDMARK)는 촬영지 주장이 아니므로 판정에서 제외합니다.
 * 판정 대상 스팟이 하나도 없으면 'unverified' 로 둡니다.
 */
export function getVerificationLevel(walk: { spots: Array<Pick<Spot, 'spot_type' | 'scene_verified'>> }): VerificationLevel {
  const targets = walk.spots.filter((spot) => spot.spot_type !== 'LANDMARK');
  if (targets.length === 0) return 'unverified';
  const verified = targets.filter((spot) => spot.scene_verified).length;
  if (verified === targets.length) return 'verified';
  if (verified > 0) return 'partial';
  return 'unverified';
}

export interface RegionChip {
  /** 필터 키 (region_key 의 첫 토큰. 예: seoul-guro -> seoul) */
  key: string;
  label: string;
}

/** "전북 전주" -> "전주", "서울 도심" -> "서울", "Jeonju, Jeonbuk" -> "Jeonju" */
export function getRegionChip(
  walk: Pick<WalkWithRelations, 'region_key' | 'region_ko' | 'region_en' | 'region_ja' | 'region_zh_tw'>,
  lang: Locale,
): RegionChip {
  const key = walk.region_key.split('-')[0];
  if (lang === 'ko') {
    const tokens = walk.region_ko.trim().split(/\s+/);
    const label = walk.region_ko.startsWith('서울') ? '서울' : (tokens[1] ?? tokens[0]);
    return { key, label };
  }
  if (key === 'seoul') {
    return { key, label: lang === 'ja' ? 'ソウル' : lang === 'zh-tw' ? '首爾' : 'Seoul' };
  }
  // "Jeonju, Jeonbuk" / "全州、全北" 처럼 쉼표(,、，)로 구분된 첫 항목을 칩 이름으로 씁니다.
  const first = field(lang, walk, 'region').split(/[,、，]/)[0].trim();
  return { key, label: first };
}

/** 코스 목록에서 중복 없이 지역 칩을 모읍니다 (등장 순서 유지). */
export function collectRegionChips(
  walks: Array<Pick<WalkWithRelations, 'region_key' | 'region_ko' | 'region_en' | 'region_ja' | 'region_zh_tw'>>,
  lang: Locale,
): RegionChip[] {
  const seen = new Set<string>();
  const chips: RegionChip[] = [];
  for (const walk of walks) {
    const chip = getRegionChip(walk, lang);
    if (seen.has(chip.key)) continue;
    seen.add(chip.key);
    chips.push(chip);
  }
  return chips;
}
