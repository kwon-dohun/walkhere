'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/** 코스 상세(/[lang]/walks/...)는 화면 전체를 지도에 쓰므로 푸터 등을 숨깁니다. */
export default function HideOnWalkDetail({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '';
  if (/^\/(ko|en|ja|zh-tw)\/walks\//.test(pathname)) return null;
  return <>{children}</>;
}
