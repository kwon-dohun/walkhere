import { Bookmark, Compass, Map as MapIcon, Search, type LucideIcon } from 'lucide-react';
import type { Dict, Locale } from '@/lib/i18n';

export interface NavItem {
  key: 'explore' | 'map' | 'search' | 'saved';
  /** 언어 접두사 뒤에 붙는 경로 */
  path: '' | '/map' | '/search' | '/saved';
  icon: LucideIcon;
  labelKey: 'navExplore' | 'navMap' | 'navSearch' | 'navSaved';
}

/** 4탭: 탐색 / 지도 / 검색 / 저장함 */
export const NAV_ITEMS: readonly NavItem[] = [
  { key: 'explore', path: '', icon: Compass, labelKey: 'navExplore' },
  { key: 'map', path: '/map', icon: MapIcon, labelKey: 'navMap' },
  { key: 'search', path: '/search', icon: Search, labelKey: 'navSearch' },
  { key: 'saved', path: '/saved', icon: Bookmark, labelKey: 'navSaved' },
];

export function navLabel(t: Dict, item: NavItem): string {
  return t[item.labelKey];
}

/** 탐색 탭은 홈과 코스 상세에서 활성화됩니다 */
export function isNavActive(pathname: string, lang: Locale, item: NavItem): boolean {
  const base = `/${lang}`;
  if (item.key === 'explore') {
    return pathname === base || pathname === `${base}/` || pathname.startsWith(`${base}/walks`);
  }
  return pathname === `${base}${item.path}` || pathname.startsWith(`${base}${item.path}/`);
}
