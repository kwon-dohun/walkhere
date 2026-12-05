'use client';

import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getKstDayCode, isClosedToday } from '@/lib/closed-days';
import { hasValidCoords } from '@/lib/geo';
import { field, getDictionary, type Locale } from '@/lib/i18n';
import { withPreview } from '@/lib/preview';
import type { WalkWithRelations } from '@/lib/schema';
import { SHEET_MID_SNAP, SHEET_SNAP_POINTS } from '@/lib/sheet';
import { focusSpotCard } from '@/lib/spot-focus';
import { useMediaQuery } from '@/lib/use-media-query';
import BookmarkButton from './BookmarkButton';
import CourseFormatBadge from './CourseFormatBadge';
import DataTierBadge from './DataTierBadge';
import { toPins } from '@/lib/pins';
import ThemeCover from './ThemeCover';
import WalkBody from './WalkBody';
import WalkMap, { type MapPoint } from './WalkMap';
import WalkSheet from './WalkSheet';

interface WalkDetailProps {
  walk: WalkWithRelations;
  lang: Locale;
  preview: boolean;
}

/** 시트가 올라오는 애니메이션이 끝난 뒤 카드로 스크롤하기 위한 대기 시간(ms) */
const SHEET_SETTLE_MS = 350;

/**
 * 코스 상세 화면.
 * - 모바일: 카카오맵을 화면 전체 배경에 고정하고 그 위에 vaul 바텀시트(스팟 타임라인)를 얹습니다.
 * - 데스크톱(lg+): 왼쪽 420px 타임라인 패널(스크롤) + 오른쪽 지도 분할 화면.
 * - 서버 렌더링/하이드레이션 단계(isDesktop === null)에서는 지도 + 데스크톱 패널(CSS 로 모바일에서는 숨김)만
 *   그리고, 마운트 후 모바일이면 시트를 띄웁니다. 패널과 시트는 동시에 렌더링되지 않아 spot-{n} id 가 중복되지 않습니다.
 */
export default function WalkDetail({ walk, lang, preview }: WalkDetailProps) {
  const t = getDictionary(lang);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const [snap, setSnap] = useState<number>(SHEET_SNAP_POINTS[0]);
  const [today, setToday] = useState<ReturnType<typeof getKstDayCode> | null>(null);
  const settleTimer = useRef<number | null>(null);

  // 한국 시간(KST) 기준 오늘 요일은 마운트 후에 계산합니다 (하이드레이션 불일치 방지).
  useEffect(() => {
    setToday(getKstDayCode());
    return () => {
      if (settleTimer.current !== null) window.clearTimeout(settleTimer.current);
    };
  }, []);

  const closedTodayNames = useMemo(() => {
    if (today === null) return [];
    return walk.spots
      .filter((spot) => isClosedToday(spot.closed_days, today))
      .map((spot) => field(lang, spot, 'name'));
  }, [walk.spots, today, lang]);

  const mapPoints: MapPoint[] = useMemo(
    () =>
      walk.spots
        .filter((spot) => hasValidCoords(spot))
        .map((spot) => ({
          id: spot.id,
          order: spot.order_index,
          name: field(lang, spot, 'name'),
          lat: spot.lat as number,
          lng: spot.lng as number,
        })),
    [walk.spots, lang],
  );

  // 핀 클릭: 모바일이면 시트를 중간 높이까지 올린 뒤 해당 스팟 카드로 스크롤+강조, 데스크톱이면 패널에서 바로 스크롤+강조
  const handleSelectSpot = useCallback(
    (order: number) => {
      if (isDesktop === false && snap < SHEET_MID_SNAP) {
        setSnap(SHEET_MID_SNAP);
        if (settleTimer.current !== null) window.clearTimeout(settleTimer.current);
        settleTimer.current = window.setTimeout(() => focusSpotCard(order, true), SHEET_SETTLE_MS);
        return;
      }
      focusSpotCard(order, true);
    },
    [isDesktop, snap],
  );

  const workTitle = field(lang, walk.work, 'title');
  const walkTitle = field(lang, walk, 'title');

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] overflow-hidden lg:grid lg:grid-cols-[420px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
      {/* 지도: 모바일은 전체 화면 배경, 데스크톱은 오른쪽 칸 */}
      <div className="absolute inset-0 lg:relative lg:inset-auto lg:col-start-2 lg:row-start-1">
        <WalkMap
          points={mapPoints}
          lang={lang}
          fill
          reserveSheet
          onSelectSpot={handleSelectSpot}
          connectLine={false}
        />
      </div>

      {/* 데스크톱 타임라인 패널 (모바일에서는 시트가 대신하므로 렌더링하지 않음) */}
      {isDesktop !== false ? (
        <aside className="hidden min-h-0 overflow-y-auto border-r border-slate-200 bg-white lg:col-start-1 lg:row-start-1 lg:block">
          <div className="relative">
            <ThemeCover
              themeColor={walk.work.theme_color}
              seed={walk.slug}
              pins={toPins(walk.spots)}
              photo={walk.spots.find((spot) => spot.photo_url)?.photo_url}
              mediaType={walk.work.media_type}
              className="px-5 pb-6 pt-4"
            >
              <Link
                href={withPreview(`/${lang}`, preview)}
                className="inline-flex items-center gap-1 rounded-full bg-white/90 py-1.5 pl-2 pr-3 text-xs font-bold text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ChevronLeft size={14} aria-hidden="true" />
                {t.backToList}
              </Link>
              <div className="mt-8 flex flex-wrap items-center gap-1.5">
                <CourseFormatBadge format={walk.course_format} lang={lang} />
                <DataTierBadge tier={walk.data_tier} lang={lang} />
                {!walk.is_published ? (
                  <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
                    {t.draftBadge}
                  </span>
                ) : null}
              </div>
              <p className="mt-3 text-xs font-bold uppercase tracking-widest text-white/70">
                {workTitle}
                {' · '}
                {walk.work.media_type === 'movie' ? t.mediaMovie : t.mediaDrama}
                {walk.work.release_year !== null ? ` · ${walk.work.release_year}` : ''}
              </p>
              <h1 className="mt-1 text-3xl font-black leading-tight tracking-tight text-white">{walkTitle}</h1>
            </ThemeCover>
            <BookmarkButton walkId={walk.id} lang={lang} className="absolute right-4 top-4" />
          </div>
          <div className="p-5">
            <WalkBody walk={walk} lang={lang} closedTodayNames={closedTodayNames} showBadges={false} />
          </div>
        </aside>
      ) : null}

      {/* 모바일 바텀시트 */}
      {isDesktop === false ? (
        <WalkSheet walk={walk} lang={lang} preview={preview} snap={snap} onSnapChange={setSnap}>
          <WalkBody walk={walk} lang={lang} closedTodayNames={closedTodayNames} />
        </WalkSheet>
      ) : null}
    </div>
  );
}
