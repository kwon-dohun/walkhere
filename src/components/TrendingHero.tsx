'use client';

import { ArrowRight, Footprints } from 'lucide-react';
import useEmblaCarousel from 'embla-carousel-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { field, getDictionary, type Locale } from '@/lib/i18n';
import { withPreview } from '@/lib/preview';
import type { WalkListItem } from '@/lib/walk-list';
import CourseFormatBadge from './CourseFormatBadge';
import ThemeCover from './ThemeCover';

interface TrendingHeroProps {
  walks: WalkListItem[];
  lang: Locale;
  preview?: boolean;
}

type EmblaApi = NonNullable<ReturnType<typeof useEmblaCarousel>[1]>;

/** 홈 상단 Now Trending 히어로 캐러셀: 스와이프 + 하단 점 인디케이터. 이미지 없이 작품 대표색 그라데이션을 씁니다. */
export default function TrendingHero({ walks, lang, preview = false }: TrendingHeroProps) {
  const t = getDictionary(lang);
  const [emblaRef, emblaApi] = useEmblaCarousel({ align: 'start', loop: false });
  const [selected, setSelected] = useState(0);
  const [snapCount, setSnapCount] = useState(0);

  const sync = useCallback((api: EmblaApi) => {
    setSnapCount(api.scrollSnapList().length);
    setSelected(api.selectedScrollSnap());
  }, []);

  useEffect(() => {
    if (!emblaApi) return;
    sync(emblaApi);
    emblaApi.on('select', sync);
    emblaApi.on('reInit', sync);
    return () => {
      emblaApi.off('select', sync);
      emblaApi.off('reInit', sync);
    };
  }, [emblaApi, sync]);

  if (walks.length === 0) return null;

  return (
    <section aria-label={t.trendingTitle}>
      <div className="mb-3 flex items-end justify-between">
        <div>
          <h2 className="text-xl font-black tracking-tight">{t.trendingTitle}</h2>
          <p className="mt-0.5 text-sm text-slate-500">{t.trendingSub}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl" ref={emblaRef}>
        <div className="flex">
          {walks.map((walk, index) => (
            <div
              key={walk.id}
              className="min-w-0 flex-[0_0_100%]"
              role="group"
              aria-roledescription="slide"
              aria-label={`${t.slideLabel} ${index + 1}/${walks.length}`}
            >
              <Link
                href={withPreview(`/${lang}/walks/${walk.slug}`, preview)}
                className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
              >
                <ThemeCover
                  themeColor={walk.work.theme_color}
                  seed={walk.slug}
                  pins={walk.pins}
                  photo={walk.photo}
                  mediaType={walk.work.media_type}
                  className="flex h-72 flex-col justify-between p-5 sm:h-80 sm:p-7"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold tracking-widest text-slate-900">
                      {t.trendingBadge}
                    </span>
                    <CourseFormatBadge format={walk.course_format} lang={lang} />
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-white/70">
                      {walk.work.media_type === 'movie' ? t.mediaMovie : t.mediaDrama}
                      {walk.work.release_year !== null ? ` · ${walk.work.release_year}` : ''}
                    </p>
                    <p className="mt-2 line-clamp-2 text-4xl font-black leading-[1.05] tracking-tight text-white sm:text-5xl">
                      {field(lang, walk.work, 'title')}
                    </p>
                    <p className="mt-3 line-clamp-1 text-sm font-semibold text-white/85">
                      {field(lang, walk, 'title')}
                    </p>
                    <div className="mt-4 flex items-center justify-between text-sm font-bold text-white">
                      <span className="inline-flex items-center gap-1.5">
                        <Footprints size={16} aria-hidden="true" />
                        {walk.spots.length} {t.spotsCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        {t.viewCourse}
                        <ArrowRight size={16} aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </ThemeCover>
              </Link>
            </div>
          ))}
        </div>
      </div>

      {snapCount > 1 ? (
        <div className="mt-3 flex justify-center gap-1.5">
          {Array.from({ length: snapCount }, (_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => emblaApi?.scrollTo(index)}
              aria-label={`${t.slideLabel} ${index + 1}/${snapCount}`}
              aria-current={index === selected ? 'true' : undefined}
              className={`h-1.5 rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                index === selected ? 'w-6 bg-slate-900' : 'w-1.5 bg-slate-300'
              }`}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
