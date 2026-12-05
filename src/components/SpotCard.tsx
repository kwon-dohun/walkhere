'use client';

import { Camera, Car, Clock, Flag, ImagePlus, MapPin, Navigation, Ticket } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatClosedDays, getKstDayCode, isClosedToday } from '@/lib/closed-days';
import { isMissing } from '@/lib/geo';
import { field, fieldOrNull, getDictionary, type Dict, type Locale } from '@/lib/i18n';
import { buildMapLinks } from '@/lib/map-links';
import type { DayCode, SiteStatus, Spot, SpotType } from '@/lib/schema';

interface SpotCardProps {
  spot: Spot;
  lang: Locale;
  regionHint: string;
  isLast: boolean;
  onShowDriver: (spot: Spot) => void;
  onReport: (spot: Spot) => void;
  onPhotoCard: (spot: Spot) => void;
}

function statusLabel(t: Dict, status: SiteStatus | null): string {
  switch (status) {
    case 'preserved':
      return t.statusPreserved;
    case 'changed_business':
      return t.statusChangedBusiness;
    case 'exterior_only':
      return t.statusExteriorOnly;
    case 'set_removed':
      return t.statusSetRemoved;
    default:
      return t.statusUnknown;
  }
}

function statusClass(status: SiteStatus | null): string {
  switch (status) {
    case 'preserved':
      return 'bg-emerald-100 text-emerald-800';
    case 'changed_business':
      return 'bg-sky-100 text-sky-800';
    case 'exterior_only':
      return 'bg-orange-100 text-orange-800';
    case 'set_removed':
      return 'bg-rose-100 text-rose-800';
    default:
      return 'bg-slate-100 text-slate-600';
  }
}

function spotTypeLabel(t: Dict, type: SpotType): string {
  switch (type) {
    case 'FILMING':
      return t.filmingSpot;
    case 'STORY':
      return t.storySpot;
    default:
      return t.landmarkSpot;
  }
}

/** 촬영지 / 스토리 / 주변 명소를 색과 테두리로 구분 (주변 명소는 점선 테두리) */
function spotTypeClass(type: SpotType): string {
  switch (type) {
    case 'FILMING':
      return 'rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-bold text-indigo-800';
    case 'STORY':
      return 'rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800';
    default:
      return 'rounded-full border border-dashed border-slate-400 bg-white px-2.5 py-1 text-xs font-bold text-slate-700';
  }
}

function valueOrNeedVerify(t: Dict, value: string | null): string | null {
  if (value === null) return null; // 정보 자체가 없는 경우는 표시하지 않음
  return isMissing(value) ? t.needVerify : value;
}

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export default function SpotCard({ spot, lang, regionHint, isLast, onShowDriver, onReport, onPhotoCard }: SpotCardProps) {
  const t = getDictionary(lang);
  const name = field(lang, spot, 'name');
  const addressRaw = fieldOrNull(lang, spot, 'address');
  const links = buildMapLinks({
    name: spot.name_ko,
    address: spot.address_ko,
    regionHint,
    lat: spot.lat,
    lng: spot.lng,
  });
  // 공공데이터 기반 스팟은 장면 설명·사진 팁이 비어 있습니다(TODO_VERIFY). 빈 안내문을 보여주지 않고 숨깁니다.
  const sceneText = field(lang, spot, 'scene');
  const photoTipText = field(lang, spot, 'photo_tip');
  const hours = valueOrNeedVerify(t, spot.hours_info);
  const fee = valueOrNeedVerify(t, spot.admission_fee);

  // 한국 시간(KST) 기준 오늘 요일. 서버/클라이언트 렌더링 불일치를 막기 위해 마운트 후에 계산합니다.
  const [today, setToday] = useState<DayCode | null>(null);
  useEffect(() => {
    setToday(getKstDayCode());
  }, []);

  const closedWeekly = formatClosedDays(spot.closed_days, lang);
  const closedNow = today !== null && isClosedToday(spot.closed_days, today);
  const isLandmark = spot.spot_type === 'LANDMARK';

  return (
    <li className="relative flex scroll-mt-4 gap-3" id={`spot-${spot.order_index}`}>
      {/* 타임라인 번호 + 세로선 */}
      <div className="flex flex-col items-center">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-extrabold text-white">
          {spot.order_index}
        </span>
        {!isLast ? <span className="mt-1 w-px flex-1 bg-slate-300" aria-hidden="true" /> : null}
      </div>

      <article className="mb-5 min-w-0 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {spot.photo_url ? (
          <figure className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={spot.photo_url} alt={name} loading="lazy" className="h-40 w-full object-cover" />
            <figcaption className="absolute bottom-1 right-2 rounded bg-black/50 px-1.5 py-0.5 text-[10px] text-white">
              사진 © 한국관광공사 (공공누리 1유형)
            </figcaption>
          </figure>
        ) : null}
        <div className="p-4 pb-3">
          {/* 오늘 휴무: 가장 먼저 눈에 띄게 */}
          {closedNow ? (
            <p
              role="alert"
              className="mb-3 inline-flex items-center rounded-lg bg-red-600 px-3 py-1.5 text-sm font-extrabold text-white"
            >
              {t.closedToday}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-1.5">
            <span className={spotTypeClass(spot.spot_type)}>{spotTypeLabel(t, spot.spot_type)}</span>
            {closedWeekly ? (
              <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-800">{closedWeekly}</span>
            ) : null}
            {spot.access_status === 'EXTERIOR_ONLY' ? (
              <span className="rounded-full bg-orange-100 px-2.5 py-1 text-xs font-bold text-orange-800">
                {t.accessExteriorOnly}
              </span>
            ) : null}
            {spot.access_status === 'RESTRICTED' ? (
              <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
                {t.accessRestricted}
              </span>
            ) : null}
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusClass(spot.site_status)}`}>
              {statusLabel(t, spot.site_status)}
            </span>
            {!spot.scene_verified && !isLandmark ? (
              <span className="rounded-full bg-yellow-100 px-2.5 py-1 text-xs font-semibold text-yellow-800">
                {t.sceneUnverified}
              </span>
            ) : null}
          </div>

          <h3 className="mt-2.5 text-lg font-extrabold leading-snug tracking-tight">{name}</h3>
          {lang !== 'ko' ? <p className="text-sm text-slate-500">{spot.name_ko}</p> : null}

          <p className="mt-1 text-xs text-slate-500">
            {t.lastVerified}: {spot.last_verified_at ?? t.notVerifiedYet}
          </p>

          <dl className="mt-3 space-y-2.5 text-sm">
            {isMissing(sceneText) ? null : (
              <div>
                <dt className="font-semibold text-slate-700">{t.scene}</dt>
                <dd className="mt-0.5 leading-relaxed text-slate-600">{sceneText}</dd>
              </div>
            )}
            {isMissing(photoTipText) ? null : (
              <div>
                <dt className="inline-flex items-center gap-1 font-semibold text-slate-700">
                  <Camera size={14} aria-hidden="true" />
                  {t.photoTip}
                </dt>
                <dd className="mt-0.5 leading-relaxed text-slate-600">{photoTipText}</dd>
              </div>
            )}
            <div>
              <dt className="inline-flex items-center gap-1 font-semibold text-slate-700">
                <MapPin size={14} aria-hidden="true" />
                {t.address}
              </dt>
              <dd className="mt-0.5 text-slate-600">{isMissing(addressRaw) ? t.needVerify : addressRaw}</dd>
            </div>
            {hours ? (
              <div>
                <dt className="inline-flex items-center gap-1 font-semibold text-slate-700">
                  <Clock size={14} aria-hidden="true" />
                  {t.hours}
                </dt>
                <dd className="mt-0.5 text-slate-600">{hours}</dd>
              </div>
            ) : null}
            {fee ? (
              <div>
                <dt className="inline-flex items-center gap-1 font-semibold text-slate-700">
                  <Ticket size={14} aria-hidden="true" />
                  {t.fee}
                </dt>
                <dd className="mt-0.5 text-slate-600">{fee}</dd>
              </div>
            ) : null}
          </dl>

          {/* 검증 출처 */}
          {spot.source_urls.length > 0 ? (
            <details className="mt-3 text-xs text-slate-500">
              <summary className="cursor-pointer font-semibold">
                {t.sources} ({spot.source_urls.length})
              </summary>
              <ul className="mt-1.5 space-y-1">
                {spot.source_urls.map((url) => (
                  <li key={url} className="break-all">
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand-700 underline underline-offset-2 hover:text-brand-800"
                    >
                      {hostnameOf(url)}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </div>

        {/* 하단 액션 바: 길찾기 3종 + Show to Driver + 제보. 손가락으로 누르기 쉬운 44px 이상 높이 */}
        <div className="border-t border-slate-100 bg-slate-50 p-3">
          <p className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-slate-500">
            <Navigation size={12} aria-hidden="true" />
            {t.navigate}
          </p>
          <div className="grid grid-cols-3 gap-2">
            <a
              href={links.naver}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center justify-center rounded-xl bg-[#03c75a] px-2 text-xs font-bold text-white active:opacity-80"
            >
              {t.navNaver}
            </a>
            <a
              href={links.kakao}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center justify-center rounded-xl bg-[#fee500] px-2 text-xs font-bold text-black active:opacity-80"
            >
              {t.navKakao}
            </a>
            <a
              href={links.google}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center justify-center rounded-xl bg-[#4285f4] px-2 text-xs font-bold text-white active:opacity-80"
            >
              {t.navGoogle}
            </a>
          </div>
          <div className="mt-2 flex gap-2">
            {lang !== 'ko' ? (
              <button
                type="button"
                onClick={() => onShowDriver(spot)}
                className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 text-sm font-bold text-white active:bg-slate-700"
              >
                <Car size={16} aria-hidden="true" />
                {t.showDriver}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onReport(spot)}
              className={`${lang === 'ko' ? 'flex-1 ' : ''}flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 active:bg-slate-100`}
            >
              <Flag size={14} aria-hidden="true" />
              {t.reportButton}
            </button>
          </div>
          <button
            type="button"
            onClick={() => onPhotoCard(spot)}
            className="mt-2 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold text-slate-800 active:bg-slate-100"
          >
            <ImagePlus size={16} aria-hidden="true" />
            {t.photoCardCreate}
          </button>
        </div>
      </article>
    </li>
  );
}
