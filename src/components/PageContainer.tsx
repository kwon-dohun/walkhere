import type { ReactNode } from 'react';

/** 홈/검색/저장함 등 일반 페이지의 폭·여백 래퍼 (코스 상세는 전체 화면을 쓰므로 사용하지 않음) */
export default function PageContainer({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-5xl px-4 pb-6 pt-4 md:pt-8 ${className}`}>{children}</div>;
}
