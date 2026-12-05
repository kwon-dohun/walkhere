'use client';

import Link from 'next/link';
import { getDictionary, type Locale } from '@/lib/i18n';
import { withPreview } from '@/lib/preview';
import { usePreview } from '@/lib/use-preview';

/** 푸터의 서비스 소개 / 개인정보 처리방침 링크. ?preview=true 상태를 유지합니다. */
export default function FooterLinks({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  const preview = usePreview();

  return (
    <nav aria-label={t.footerLinksLabel} className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
      <Link href={withPreview(`/${lang}/about`, preview)} className="text-slate-700 hover:underline">
        {t.footerAbout}
      </Link>
      <Link href={withPreview(`/${lang}/privacy`, preview)} className="text-slate-700 hover:underline">
        {t.footerPrivacy}
      </Link>
    </nav>
  );
}
