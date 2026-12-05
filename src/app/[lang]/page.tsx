import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OnboardingGate } from '@/components/Onboarding';
import PageContainer from '@/components/PageContainer';
import TrendingHero from '@/components/TrendingHero';
import WalkExplorer from '@/components/WalkExplorer';
import { getWalks } from '@/lib/data';
import { getDictionary, isLocale, languageAlternates, ogAlternateLocales, ogLocale } from '@/lib/i18n';
import { isPreviewParam } from '@/lib/preview';
import { toListItem } from '@/lib/walk-list';

// searchParams(?preview=true)를 읽기 때문에 이 페이지는 요청 시점에 렌더링됩니다.

type HomeSearchParams = { preview?: string | string[] };

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<HomeSearchParams>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const preview = isPreviewParam((await searchParams).preview);
  const t = getDictionary(lang);

  return {
    title: { absolute: `WalkHere - ${t.siteTagline}` },
    description: t.siteDescription,
    // 미리보기 화면은 검색 엔진에 노출하지 않습니다.
    robots: preview ? { index: false, follow: false } : undefined,
    alternates: {
      canonical: `/${lang}`,
      languages: languageAlternates(''),
    },
    openGraph: {
      title: `WalkHere - ${t.siteTagline}`,
      description: t.siteDescription,
      url: `/${lang}`,
      locale: ogLocale(lang),
      alternateLocale: ogAlternateLocales(lang),
    },
  };
}

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<HomeSearchParams>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const preview = isPreviewParam((await searchParams).preview);
  const t = getDictionary(lang);
  // 기본은 is_published=true 코스만. ?preview=true 일 때만 비공개 초안 포함.
  const { walks, source } = await getWalks(preview);
  // 코스가 많아져도 홈 페이로드가 커지지 않도록 목록 화면에는 스팟을 줄인 가벼운 형태만 보냅니다.
  const items = walks.map((walk) => toListItem(walk));
  const trending = items.filter((walk) => walk.is_trending);

  return (
    <PageContainer>
      <h1 className="mb-5 text-3xl font-black leading-tight tracking-tight sm:text-4xl">{t.exploreHeadline}</h1>

      {preview ? (
        <p className="mb-5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-900">
          {t.previewBanner}
        </p>
      ) : null}

      {preview ? null : <OnboardingGate walks={trending} lang={lang} />}
      <TrendingHero walks={trending} lang={lang} preview={preview} />
      <WalkExplorer walks={items} lang={lang} preview={preview} />

      <p className="mt-8 text-xs text-slate-400">
        {source === 'supabase' ? t.dataSourceSupabase : t.dataSourceLocal}
      </p>
    </PageContainer>
  );
}
