import { NextResponse, type NextRequest } from 'next/server';
import { defaultLocale, locales } from '@/lib/i18n';

/**
 * 언어 prefix 가 없는 경로는 /ko 로 리다이렉트합니다. (예: / -> /ko, /walks/x -> /ko/walks/x)
 * 지원 언어: ko / en / ja / zh-tw (src/lib/i18n.ts 의 locales 가 단일 출처).
 * 정적 파일(점 포함), _next, api 는 제외하고, 운영자용 /admin 은 언어와 무관하므로 건드리지 않습니다.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return NextResponse.next();
  const hasLocale = locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLocale}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next|api|.*\\..*).*)'],
};
