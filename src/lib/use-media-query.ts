'use client';

import { useCallback, useSyncExternalStore } from 'react';

/**
 * CSS 미디어 쿼리 일치 여부. 서버/하이드레이션 단계에서는 null(알 수 없음)을 반환하고,
 * 마운트 후 true/false 로 바뀝니다. null 인 동안은 CSS 반응형 마크업으로 대체하세요.
 */
export function useMediaQuery(query: string): boolean | null {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [query],
  );
  const getSnapshot = useCallback(() => window.matchMedia(query).matches, [query]);

  return useSyncExternalStore<boolean | null>(subscribe, getSnapshot, () => null);
}
