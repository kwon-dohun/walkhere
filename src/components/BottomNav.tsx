'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getDictionary, type Locale } from '@/lib/i18n';
import { withPreview } from '@/lib/preview';
import { useSavedWalks } from '@/lib/saved-walks';
import { usePreview } from '@/lib/use-preview';
import { isNavActive, NAV_ITEMS, navLabel } from './nav-items';

/**
 * 모바일 하단 4탭 내비게이션 (탐색 / 지도 / 검색 / 저장함). md 이상에서는 숨기고 헤더 메뉴를 씁니다.
 * 코스 상세에서는 바텀시트가 화면 아래를 쓰므로 숨깁니다.
 */
export default function BottomNav({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  const pathname = usePathname() ?? `/${lang}`;
  const preview = usePreview();
  const { savedIds, ready } = useSavedWalks();

  if (pathname.startsWith(`/${lang}/walks/`)) return null;

  return (
    <nav
      aria-label={t.navAria}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {NAV_ITEMS.map((item) => {
          const active = isNavActive(pathname, lang, item);
          const Icon = item.icon;
          const showCount = item.key === 'saved' && ready && savedIds.length > 0;
          return (
            <li key={item.key}>
              <Link
                href={withPreview(`/${lang}${item.path}`, preview)}
                aria-current={active ? 'page' : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors focus:outline-none focus-visible:bg-slate-100 ${
                  active ? 'text-slate-900' : 'text-slate-400 active:text-slate-600'
                }`}
              >
                <span className="relative">
                  <Icon size={22} strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
                  {showCount ? (
                    <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold leading-none text-white">
                      {savedIds.length}
                    </span>
                  ) : null}
                </span>
                {navLabel(t, item)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
