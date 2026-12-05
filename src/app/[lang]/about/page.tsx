import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ContactInfo from '@/components/ContactInfo';
import LegalDocument from '@/components/LegalDocument';
import PageContainer from '@/components/PageContainer';
import { getDictionary, isLocale, languageAlternates, ogAlternateLocales, ogLocale } from '@/lib/i18n';
import { ABOUT_CONTENT } from '@/lib/legal-content';

// 검색 파라미터를 읽지 않으므로 정적으로 생성됩니다. (언어 목록은 [lang]/layout.tsx 의 generateStaticParams)

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  const path = `/${lang}/about`;

  return {
    title: t.aboutTitle,
    description: t.aboutDescription,
    alternates: {
      canonical: path,
      languages: languageAlternates('/about'),
    },
    openGraph: {
      title: t.aboutTitle,
      description: t.aboutDescription,
      url: path,
      locale: ogLocale(lang),
      alternateLocale: ogAlternateLocales(lang),
    },
  };
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <PageContainer>
      <div className="max-w-3xl">
      <h1 className="text-3xl font-black tracking-tight">{t.aboutTitle}</h1>
      <LegalDocument doc={ABOUT_CONTENT[lang]} />
      <ContactInfo lang={lang} showOperator={false} />
      </div>
    </PageContainer>
  );
}
