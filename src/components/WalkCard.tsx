'use client';

import { Clock, MapPin } from 'lucide-react';
import Link from 'next/link';
import { field, formatDuration, getDictionary, type Locale } from '@/lib/i18n';
import { withPreview } from '@/lib/preview';
import type { WalkListItem } from '@/lib/walk-list';
import { getVerificationLevel } from '@/lib/walk-meta';
import BookmarkButton from './BookmarkButton';
import CourseFormatBadge from './CourseFormatBadge';
import DataTierBadge from './DataTierBadge';
import ThemeCover from './ThemeCover';
import VerificationBadge from './VerificationBadge';

interface WalkCardProps {
  walk: WalkListItem;
  lang: Locale;
  /** 미리보기 모드이면 상세 링크에도 ?preview=true 를 유지합니다 */
  preview?: boolean;
}

/**
 * 매거진 스타일 코스 카드.
 * 링크(<a>)와 북마크 버튼(<button>)은 서로 중첩하지 않고 형제로 두어, 버튼을 카드 위에 겹쳐 놓습니다.
 */
export default function WalkCard({ walk, lang, preview = false }: WalkCardProps) {
  const t = getDictionary(lang);
  const duration = formatDuration(walk.duration_min, lang);
  const level = getVerificationLevel(walk);

  return (
    <article className="relative">
      <Link
        href={withPreview(`/${lang}/walks/${walk.slug}`, preview)}
        className="group block overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/80 transition active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 md:hover:-translate-y-0.5 md:hover:shadow-lg"
      >
        <ThemeCover
          themeColor={walk.work.theme_color}
          seed={walk.slug}
          pins={walk.pins}
          photo={walk.photo}
          mediaType={walk.work.media_type}
          className="flex h-44 flex-col justify-between p-4"
        >
          <div className="flex flex-wrap items-center gap-1.5 pr-12">
            <CourseFormatBadge format={walk.course_format} lang={lang} />
            <DataTierBadge tier={walk.data_tier} lang={lang} />
            {walk.is_trending ? (
              <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-slate-900">
                {t.trendingBadge}
              </span>
            ) : null}
            {!walk.is_published ? (
              <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
                {t.draftBadge}
              </span>
            ) : null}
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-white/70">
              {walk.work.media_type === 'movie' ? t.mediaMovie : t.mediaDrama}
              {walk.work.release_year !== null ? ` · ${walk.work.release_year}` : ''}
            </p>
            <p className="mt-1 line-clamp-2 text-2xl font-black leading-tight tracking-tight text-white">
              {field(lang, walk.work, 'title')}
            </p>
          </div>
        </ThemeCover>

        <div className="p-4">
          <h3 className="line-clamp-2 text-base font-bold leading-snug">{field(lang, walk, 'title')}</h3>
          <p className="mt-1 text-sm text-slate-500">{field(lang, walk, 'region')}</p>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Clock size={14} aria-hidden="true" />
              {duration ?? t.durationUnknown}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin size={14} aria-hidden="true" />
              {walk.spots.length} {t.spotsCount}
            </span>
            {walk.data_tier === 'CURATED' ? <VerificationBadge level={level} lang={lang} /> : null}
          </p>
        </div>
      </Link>

      <BookmarkButton walkId={walk.id} lang={lang} className="absolute right-3 top-3 z-10" />
    </article>
  );
}
