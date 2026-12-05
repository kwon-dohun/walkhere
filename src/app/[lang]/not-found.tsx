import Link from 'next/link';
import PageContainer from '@/components/PageContainer';

/** 언어 정보를 알 수 없는 컨텍스트이므로 한/영 병기 */
export default function NotFound() {
  return (
    <PageContainer className="py-16 text-center">
      <p className="text-5xl font-extrabold text-brand-700">404</p>
      <h1 className="mt-4 text-xl font-bold">페이지를 찾을 수 없어요 · Page not found</h1>
      <p className="mt-2 text-sm text-slate-600">
        주소를 확인하거나 홈으로 돌아가 주세요. / Please check the address or go back home.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/ko" className="rounded-full bg-brand-700 px-5 py-2 text-sm font-bold text-white">
          홈
        </Link>
        <Link href="/en" className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-bold">
          Home
        </Link>
      </div>
    </PageContainer>
  );
}
