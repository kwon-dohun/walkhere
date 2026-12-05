import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import GlobalMapView from '@/components/GlobalMapView';
import PageContainer from '@/components/PageContainer';
import { getWalks } from '@/lib/data';
import { getDictionary, isLocale, languageAlternates, ogAlternateLocales, ogLocale } from '@/lib/i18n';
import { buildMapData } from '@/lib/map-spots';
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
    title: t.mapPageTitle,
    description: t.mapPageDesc,
    // 비공개 초안이 보이는 미리보기 화면은 검색 엔진에 노출하지 않습니다.
    robots: preview ? { index: false, follow: false } : undefined,
    alternates: {
      canonical: `/${lang}/map`,
      languages: languageAlternates('/map'),
    },
    openGraph: {
      type: 'website',
      title: t.mapPageTitle,
      description: t.mapPageDesc,
      url: `/${lang}/map`,
      siteName: 'WalkHere',
      locale: ogLocale(lang),
      alternateLocale: ogAlternateLocales(lang),
    },
  };
}

export default async function MapPage({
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
  // 공개 코스만 (preview 일 때는 비공개 초안 포함). 유효 좌표가 있는 스팟만 지도용 데이터로 변환합니다.
  const { walks } = await getWalks(preview);
  const mapData = buildMapData(walks, lang);

  return (
    <PageContainer>
      <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{t.mapPageTitle}</h1>
      <p className="mt-1 max-w-2xl text-sm text-slate-600">{t.mapPageDesc}</p>
      <div className="mt-4">
        <GlobalMapView data={mapData} lang={lang} preview={preview} />
      </div>
    </PageContainer>
  );
}
