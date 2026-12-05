'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PREVIEW_PARAM } from './preview';

/**
 * 현재 URL 에 ?preview=true 가 있는지 알려줍니다. (탭/언어 전환 링크가 미리보기 상태를 유지하도록)
 * useSearchParams 는 정적 페이지에서 Suspense 경계를 요구하므로, 마운트 후/경로 변경 시
 * window.location.search 를 직접 읽습니다.
 */
export function usePreview(): boolean {
  const pathname = usePathname();
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    setPreview(new URLSearchParams(window.location.search).get(PREVIEW_PARAM) === 'true');
  }, [pathname]);

  return preview;
}
