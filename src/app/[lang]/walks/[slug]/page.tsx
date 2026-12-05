import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import WalkDetail from '@/components/WalkDetail';
import { getWalkBySlug, getWalks } from '@/lib/data';
import { field, isLocale, languageAlternates, locales, ogAlternateLocales, ogLocale } from '@/lib/i18n';
import { isPreviewParam } from '@/lib/preview';

// searchParams(?preview=true)를 읽기 때문에 이 페이지는 요청 시점에 렌더링됩니다.

type PageParams = { lang: string; slug: string };
type PageSearchParams = { preview?: string | string[] };

/** 공개 코스만 사전 생성 대상입니다. 비공개 초안은 ?preview=true 로만 열립니다. */
export async function generateStaticParams() {
  const { walks } = await getWalks(false);
  return locales.flatMap((lang) => walks.map((walk) => ({ lang, slug: walk.slug })));
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<PageSearchParams>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const preview = isPreviewParam((await searchParams).preview);
  const walk = await getWalkBySlug(slug, preview);
  if (!walk) return {};

  const title = field(lang, walk, 'title');
  const description = field(lang, walk, 'summary');
  const path = `/${lang}/walks/${slug}`;

  return {
    title,
    description,
    // 비공개 초안은 미리보기로 열려도 검색 엔진에 노출하지 않습니다.
    robots: walk.is_published && !preview ? undefined : { index: false, follow: false },
    alternates: {
      canonical: path,
      languages: languageAlternates(`/walks/${slug}`),
    },
    openGraph: {
      type: 'article',
      title,
      description,
      url: path,
      siteName: 'WalkHere',
      locale: ogLocale(lang),
      alternateLocale: ogAlternateLocales(lang),
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function WalkDetailPage({
  params,
  searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<PageSearchParams>;
}) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();

  const preview = isPreviewParam((await searchParams).preview);
  // preview=false 이면 비공개 코스는 찾을 수 없으므로 404 가 됩니다.
  const walk = await getWalkBySlug(slug, preview);
  if (!walk) notFound();

  return <WalkDetail walk={walk} lang={lang} preview={preview} />;
}
