'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getDictionary, type Locale } from '@/lib/i18n';
import { withPreview } from '@/lib/preview';
import { usePreview } from '@/lib/use-preview';
import { isNavActive, NAV_ITEMS, navLabel } from './nav-items';

/** md 이상 헤더에 보이는 가로 메뉴 (모바일에서는 BottomNav 가 대신함) */
export default function NavLinks({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  const pathname = usePathname() ?? `/${lang}`;
  const preview = usePreview();

  return (
    <nav aria-label={t.navAria} className="hidden items-center gap-1 md:flex">
      {NAV_ITEMS.map((item) => {
        const active = isNavActive(pathname, lang, item);
        const Icon = item.icon;
        return (
          <Link
            key={item.key}
            href={withPreview(`/${lang}${item.path}`, preview)}
            aria-current={active ? 'page' : undefined}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
              active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon size={16} strokeWidth={2} aria-hidden="true" />
            {navLabel(t, item)}
          </Link>
        );
      })}
    </nav>
  );
}
