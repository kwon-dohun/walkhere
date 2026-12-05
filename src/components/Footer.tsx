import { getDictionary, type Locale } from '@/lib/i18n';
import FooterLinks from './FooterLinks';

export default function Footer({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);

  return (
    <footer className="mt-10 border-t border-slate-200 bg-white">
      {/* 모바일에서는 하단 탭바(약 64px + 안전영역)에 가리지 않도록 여백을 둡니다 */}
      <div className="mx-auto max-w-5xl px-4 pb-28 pt-6 text-xs leading-relaxed text-slate-500 md:pb-8">
        <FooterLinks lang={lang} />
        <p>{t.footerNote}</p>
        <p className="mt-2">© WalkHere</p>
      </div>
    </footer>
  );
}
