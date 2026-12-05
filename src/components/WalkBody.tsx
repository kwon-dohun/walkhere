'use client';

import { AlertTriangle, ImagePlus } from 'lucide-react';
import { useCallback, useState } from 'react';
import { hasRoute } from '@/lib/course-format';
import { field, fieldOrNull, formatDuration, getDictionary, type Dict, type Locale } from '@/lib/i18n';
import type { Spot, WalkWithRelations } from '@/lib/schema';
import CourseFormatBadge from './CourseFormatBadge';
import DataTierBadge from './DataTierBadge';
import PhotoCardModal from './PhotoCardModal';
import SpotList from './SpotList';

interface WalkBodyProps {
  walk: WalkWithRelations;
  lang: Locale;
  /** 오늘(KST) 휴무인 스팟 이름들. 비어 있으면 배너를 숨깁니다 */
  closedTodayNames: string[];
  /** 코스 형식/초안 배지 줄 표시 여부 (데스크톱 패널은 커버에 이미 표시하므로 false) */
  showBadges?: boolean;
}

function difficultyLabel(t: Dict, difficulty: 'easy' | 'moderate' | 'hard' | null): string | null {
  if (difficulty === 'easy') return t.difficultyEasy;
  if (difficulty === 'moderate') return t.difficultyModerate;
  if (difficulty === 'hard') return t.difficultyHard;
  return null;
}

/** 바텀시트와 데스크톱 패널이 함께 쓰는 본문: 휴무 배너 + 안내 + 요약 + 스팟 타임라인 */
export default function WalkBody({ walk, lang, closedTodayNames, showBadges = true }: WalkBodyProps) {
  const t = getDictionary(lang);
  // 포토카드 모달: open=true 이고 spot=null 이면 코스 완주 카드, spot 이 있으면 그 스팟이 미리 선택됩니다.
  const [photoCard, setPhotoCard] = useState<{ spot: Spot | null } | null>(null);
  const openCoursePhotoCard = useCallback(() => setPhotoCard({ spot: null }), []);
  const openSpotPhotoCard = useCallback((spot: Spot) => setPhotoCard({ spot }), []);
  const closePhotoCard = useCallback(() => setPhotoCard(null), []);
  const duration = formatDuration(walk.duration_min, lang);
  const difficulty = difficultyLabel(t, walk.difficulty);
  const transport = fieldOrNull(lang, walk, 'transport_note');
  // 주변 명소(LANDMARK)는 촬영지 주장이 아니므로 "장면 검수 전" 판정에서 제외합니다.
  const hasUnverified = walk.spots.some((spot) => spot.spot_type !== 'LANDMARK' && !spot.scene_verified);
  const isPublicData = walk.data_tier === 'PUBLIC_DATA';
  const routed = hasRoute(walk.course_format);

  const metaItems: { label: string; value: string }[] = [
    { label: t.region, value: field(lang, walk, 'region') },
    ...(duration ? [{ label: t.duration, value: duration }] : []),
    ...(walk.distance_km !== null ? [{ label: t.distance, value: `${walk.distance_km} km` }] : []),
    ...(difficulty ? [{ label: t.difficulty, value: difficulty }] : []),
    ...(transport ? [{ label: t.transport, value: transport }] : []),
  ];

  return (
    <div>
      {/* 오늘 휴무 주의: 가장 위에 빨간 배너 */}
      {closedTodayNames.length > 0 ? (
        <div role="alert" className="mb-4 flex items-start gap-3 rounded-2xl bg-red-600 p-4 text-white">
          <AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-extrabold">{t.closedBannerTitle}</p>
            <p className="mt-0.5 text-sm text-red-50">
              {t.closedBannerBody}: {closedTodayNames.join(', ')}
            </p>
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={openCoursePhotoCard}
        className="mb-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white active:bg-slate-700"
      >
        <ImagePlus size={16} aria-hidden="true" />
        {t.photoCardCreate}
      </button>

      {showBadges ? (
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <CourseFormatBadge format={walk.course_format} lang={lang} />
          <DataTierBadge tier={walk.data_tier} lang={lang} />
          {!walk.is_published ? (
            <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">{t.draftBadge}</span>
          ) : null}
        </div>
      ) : null}

      {isPublicData ? (
        <p
          role="note"
          className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900"
        >
          {t.dataTierPublicNotice}
        </p>
      ) : null}

      {!routed ? <p className="mb-4 text-sm text-slate-600">{t.collectionHint}</p> : null}

      {!walk.is_published ? (
        <p className="mb-4 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-900">
          {t.draftWalkNotice}
        </p>
      ) : null}

      <p className="text-sm leading-relaxed text-slate-600">{field(lang, walk, 'summary')}</p>

      <dl className="mt-4 grid grid-cols-2 gap-2">
        {metaItems.map((item) => (
          <div key={item.label} className="min-w-0 rounded-xl bg-slate-50 px-3 py-2">
            <dt className="text-xs font-bold text-slate-500">{item.label}</dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-800">{item.value}</dd>
          </div>
        ))}
      </dl>

      {hasUnverified && !isPublicData ? (
        <p className="mt-4 rounded-2xl border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-900">
          {t.draftNotice}
        </p>
      ) : null}

      <section className="mt-6" aria-labelledby="timeline-title">
        <h2 id="timeline-title" className="text-lg font-extrabold tracking-tight">
          {routed ? t.timelineTitle : t.collectionListTitle}
        </h2>
        <SpotList
          spots={walk.spots}
          lang={lang}
          regionHint={walk.region_ko}
          onPhotoCard={openSpotPhotoCard}
          connected={routed}
        />
      </section>

      {photoCard ? <PhotoCardModal lang={lang} walk={walk} initialSpot={photoCard.spot} onClose={closePhotoCard} /> : null}
    </div>
  );
}
