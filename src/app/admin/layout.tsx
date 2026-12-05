import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '../globals.css';

// 운영자 전용 화면: 언어 prefix 가 없고, 검색 엔진에 노출하지 않습니다.
// (app/layout.tsx 가 없으므로 이 레이아웃이 /admin 의 root layout 입니다)
export const metadata: Metadata = {
  title: 'WalkHere Admin',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900">{children}</body>
    </html>
  );
}
