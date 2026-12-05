import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PageContainer from '@/components/PageContainer';
import SearchView from '@/components/SearchView';
import { getWalks } from '@/lib/data';
import { toListItem } from '@/lib/walk-list';
import { getDictionary, isLocale, languageAlternates } from '@/lib/i18n';
import { isPreviewParam } from '@/lib/preview';

// searchParams(?preview=true)를 읽기 때문에 이 페이지는 요청 시점에 렌더링됩니다.

type SearchParams = { preview?: string | string[] };

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const preview = isPreviewParam((await searchParams).preview);
  const t = getDictionary(lang);

  return {
    title: t.navSearch,
    robots: preview ? { index: false, follow: false } : undefined,
    alternates: {
      canonical: `/${lang}/search`,
      languages: languageAlternates('/search'),
    },
  };
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const preview = isPreviewParam((await searchParams).preview);
  const { walks } = await getWalks(preview);

  return (
    <PageContainer>
      <SearchView walks={walks.map((walk) => toListItem(walk, true))} lang={lang} preview={preview} />
    </PageContainer>
  );
}
