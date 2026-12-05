import type { MetadataRoute } from 'next';
import { getWalks } from '@/lib/data';
import { languageAlternates, locales } from '@/lib/i18n';
import { SITE_URL } from '@/lib/site';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // 비공개 초안 코스는 sitemap 에 절대 넣지 않습니다 (includeDrafts=false + is_published 재확인).
  const { walks: allWalks } = await getWalks(false);
  const walks = allWalks.filter((walk) => walk.is_published);
  const now = new Date();

  // 4개 언어(ko/en/ja/zh-TW) 모두 서로의 hreflang 대체 URL 로 연결합니다.
  const home: MetadataRoute.Sitemap = locales.map((lang) => ({
    url: `${SITE_URL}/${lang}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 1,
    alternates: { languages: languageAlternates('', SITE_URL) },
  }));

  // 통합 지도 (/map): 공개 코스만 보여주는 기본 화면이 색인 대상입니다.
  const mapPages: MetadataRoute.Sitemap = locales.map((lang) => ({
    url: `${SITE_URL}/${lang}/map`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.6,
    alternates: { languages: languageAlternates('/map', SITE_URL) },
  }));

  // 안내/법적 페이지 (/about, /privacy)
  const infoPages: MetadataRoute.Sitemap = (['about', 'privacy'] as const).flatMap((page) =>
    locales.map((lang) => ({
      url: `${SITE_URL}/${lang}/${page}`,
      lastModified: now,
      changeFrequency: 'yearly' as const,
      priority: 0.3,
      alternates: { languages: languageAlternates(`/${page}`, SITE_URL) },
    })),
  );

  const walkPages: MetadataRoute.Sitemap = walks.flatMap((walk) =>
    locales.map((lang) => ({
      url: `${SITE_URL}/${lang}/walks/${walk.slug}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
      alternates: { languages: languageAlternates(`/walks/${walk.slug}`, SITE_URL) },
    })),
  );

  return [...home, ...mapPages, ...walkPages, ...infoPages];
}
