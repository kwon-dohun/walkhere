import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PageContainer from '@/components/PageContainer';
import SavedView from '@/components/SavedView';
import { getWalks } from '@/lib/data';
import { toListItem } from '@/lib/walk-list';
import { getDictionary, isLocale } from '@/lib/i18n';
import { isPreviewParam } from '@/lib/preview';

// searchParams(?preview=true)를 읽기 때문에 이 페이지는 요청 시점에 렌더링됩니다.

type SearchParams = { preview?: string | string[] };

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);

  return {
    title: t.savedTitle,
    // 개인 저장 목록 화면이므로 검색 엔진에 노출하지 않습니다.
    robots: { index: false, follow: false },
  };
}

export default async function SavedPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const preview = isPreviewParam((await searchParams).preview);
  const t = getDictionary(lang);
  const { walks } = await getWalks(preview);

  return (
    <PageContainer>
      <h1 className="text-3xl font-black tracking-tight">{t.savedTitle}</h1>
      <p className="mb-5 mt-1 text-sm text-slate-500">{t.savedSub}</p>
      <SavedView walks={walks.map((walk) => toListItem(walk))} lang={lang} preview={preview} />
    </PageContainer>
  );
}
