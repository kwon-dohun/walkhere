import { MapPin } from 'lucide-react';
import Link from 'next/link';
import { getDictionary, type Locale } from '@/lib/i18n';
import LanguageToggle from './LanguageToggle';
import NavLinks from './NavLinks';

export default function Header({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-4 px-4">
        <Link
          href={`/${lang}`}
          className="flex items-center gap-1.5 text-lg font-black tracking-tight text-slate-900"
        >
          <MapPin size={20} strokeWidth={2.4} className="text-brand-700" aria-hidden="true" />
          <span>{t.siteName}</span>
        </Link>
        <NavLinks lang={lang} />
        <LanguageToggle lang={lang} label={t.langToggleLabel} />
      </div>
    </header>
  );
}
