'use client';

import { Crosshair, Loader2, MapPin, X } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatClosedDays, getKstDayCode, isClosedToday } from '@/lib/closed-days';
import { courseFormatLabel } from '@/lib/course-format';
import { distanceKm } from '@/lib/geo';
import { getDictionary, type Dict, type Locale } from '@/lib/i18n';
import { KAKAO_APP_KEY, loadKakaoSdk } from '@/lib/kakao-sdk';
import { expandMapSpots, type MapData } from '@/lib/map-spots';
import { withPreview } from '@/lib/preview';
import { COURSE_FORMATS, type CourseFormat, type DayCode } from '@/lib/schema';

interface GlobalMapViewProps {
  /** 서버에서 만든 압축 지도 데이터 (유효 좌표가 있는 스팟만, 공개 코스 / preview 시 초안 포함) */
  data: MapData;
  lang: Locale;
  /** ?preview=true 상태. 코스 링크에도 유지합니다 */
  preview: boolean;
}

type FormatFilter = 'ALL' | CourseFormat;
type Radius = 5 | 20 | 'all';
type GeoState = 'idle' | 'locating' | 'ok' | 'denied' | 'unsupported' | 'failed';
type MapStatus = 'loading' | 'ready' | 'error';

interface UserPosition {
  lat: number;
  lng: number;
}

const RADIUS_OPTIONS: readonly Radius[] = [5, 20, 'all'];
/** 대한민국 중심부 (전체 보기 초기 화면) */
const KOREA_CENTER = { lat: 36.4, lng: 127.9 };
const USER_DOT_CLASS = 'walkhere-user-dot';
/** 지도를 못 쓸 때 보여주는 목록은 이만큼씩만 그리고 [더 보기]로 늘립니다 (스팟이 수천 개여도 목록이 무겁지 않게) */
const FALLBACK_PAGE_SIZE = 50;
/** 같은 색·상태의 핀은 MarkerImage 한 개를 공유합니다. 마커 수천 개가 이미지 객체를 하나씩 만들지 않도록 */
const CLOSED_PIN_COLOR = '#94a3b8';

interface MarkerEntry {
  marker: kakao.maps.Marker;
  handler: () => void;
  /** 오늘 휴무라 회색 핀으로 그렸는지 (오늘 요일이 정해지면 핀을 다시 그려야 하므로 기억해 둡니다) */
  closed: boolean;
}

/** 작품 대표색으로 칠한 핀 이미지(SVG data URI). 오늘 휴무인 핀은 회색으로 흐리게 보여줍니다. */
function pinImageSrc(color: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="40" viewBox="0 0 30 40">` +
    `<path d="M15 39C15 39 2 24 2 14a13 13 0 0 1 26 0c0 10-13 25-13 25z" fill="${color}" stroke="#ffffff" stroke-width="2"/>` +
    `<circle cx="15" cy="14" r="5" fill="#ffffff"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function formatLabel(t: Dict, format: FormatFilter): string {
  return format === 'ALL' ? t.mapFormatAll : courseFormatLabel(t, format);
}

const FORMAT_FILTERS: readonly FormatFilter[] = ['ALL', ...COURSE_FORMATS];

/**
 * "내 주변 성지" 통합 지도.
 * - 카카오맵 MarkerClusterer 로 모든 스팟 핀을 묶어 보여줍니다 (줌아웃 시 자동 클러스터링).
 * - 스팟이 수천 개여도 버티도록: 핀 이미지는 색/상태별로 한 번만 만들어 공유하고, 필터가 바뀌면 전체를 지우고 다시 만들지 않고
 *   "추가·삭제된 마커만" 클러스터러에 반영한 뒤 한 번만 다시 그립니다.
 * - [내 위치] + 반경(5km / 20km / 전체), [오늘 영업 중만 보기](KST), 코스 형식 필터.
 * - 핀을 누르면 하단에 스팟명 / 작품명 / 오늘 휴무 여부 / [코스 보러가기] 미니 카드가 뜹니다.
 * - 앱 키가 없거나 SDK 로딩에 실패해도 에러 없이 안내와 스팟 목록을 보여줍니다.
 * - 내 위치는 브라우저 안에서 거리 계산에만 쓰고 서버로 보내지 않습니다.
 */
export default function GlobalMapView({ data, lang, preview }: GlobalMapViewProps) {
  const t = getDictionary(lang);
  const spots = useMemo(() => expandMapSpots(data), [data]);

  const [format, setFormat] = useState<FormatFilter>('ALL');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [radius, setRadius] = useState<Radius>('all');
  const [userPos, setUserPos] = useState<UserPosition | null>(null);
  const [geoState, setGeoState] = useState<GeoState>('idle');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mapStatus, setMapStatus] = useState<MapStatus>('loading');
  // 한국 시간(KST) 오늘 요일. 서버/클라이언트 렌더링 불일치를 막기 위해 마운트 후에 계산합니다.
  const [today, setToday] = useState<DayCode | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<kakao.maps.Map | null>(null);
  const clustererRef = useRef<kakao.maps.MarkerClusterer | null>(null);
  /** spot.id -> 현재 클러스터러에 올라간 마커 (필터가 바뀔 때 차이만 반영하려고 보관) */
  const markerCacheRef = useRef<Map<string, MarkerEntry>>(new Map());
  /** 핀 색상별 MarkerImage 캐시 (지도를 새로 만들 때 비웁니다) */
  const pinImageCacheRef = useRef<Map<string, kakao.maps.MarkerImage>>(new Map());
  const [fallbackLimit, setFallbackLimit] = useState(FALLBACK_PAGE_SIZE);

  useEffect(() => {
    setToday(getKstDayCode());
  }, []);

  const mapAvailable = KAKAO_APP_KEY !== '' && mapStatus !== 'error';
  const radiusActive = userPos !== null && radius !== 'all';

  const filtered = useMemo(() => {
    return spots.filter((spot) => {
      if (format !== 'ALL' && spot.courseFormat !== format) return false;
      if (onlyOpen && today !== null && isClosedToday(spot.closedDays, today)) return false;
      if (userPos && radius !== 'all' && distanceKm(userPos, spot) > radius) return false;
      return true;
    });
  }, [spots, format, onlyOpen, today, userPos, radius]);

  const selected = useMemo(() => filtered.find((spot) => spot.id === selectedId) ?? null, [filtered, selectedId]);
  const selectedClosedToday = selected !== null && today !== null && isClosedToday(selected.closedDays, today);
  const selectedClosedWeekly = selected ? formatClosedDays(selected.closedDays, lang) : null;

  // ---- 지도 생성 (한 번만) ----
  useEffect(() => {
    if (KAKAO_APP_KEY === '' || spots.length === 0) return;

    let cancelled = false;
    const cleanups: Array<() => void> = [];
    setMapStatus('loading');

    loadKakaoSdk(KAKAO_APP_KEY)
      .then(() => {
        const container = containerRef.current;
        const maps = window.kakao?.maps;
        if (cancelled || !container || !maps) return;

        const map = new maps.Map(container, {
          center: new maps.LatLng(KOREA_CENTER.lat, KOREA_CENTER.lng),
          level: 13,
        });
        map.setZoomable(true);
        map.addControl(new maps.ZoomControl(), maps.ControlPosition.RIGHT);

        // 클러스터 원: 개수가 많을수록 크고 진하게 (calculator 경계 10 / 30 / 100, 스타일 4개)
        const clusterBase = {
          color: '#ffffff',
          textAlign: 'center',
          fontWeight: '800',
          borderRadius: '50%',
          border: '2px solid #ffffff',
        };
        const clusterer = new maps.MarkerClusterer({
          map,
          averageCenter: true,
          minLevel: 5,
          minClusterSize: 2,
          gridSize: 60,
          calculator: [10, 30, 100],
          styles: [
            { ...clusterBase, width: '40px', height: '40px', lineHeight: '36px', background: 'rgba(15,118,110,0.92)', fontSize: '14px' },
            { ...clusterBase, width: '50px', height: '50px', lineHeight: '46px', background: 'rgba(19,78,74,0.94)', fontSize: '15px' },
            { ...clusterBase, width: '60px', height: '60px', lineHeight: '56px', background: 'rgba(4,47,46,0.96)', fontSize: '16px' },
            { ...clusterBase, width: '70px', height: '70px', lineHeight: '66px', background: 'rgba(2,32,31,0.97)', fontSize: '17px' },
          ],
        });

        mapRef.current = map;
        clustererRef.current = clusterer;

        // 컨테이너 크기가 바뀌면(회전, 창 크기) 지도를 다시 배치합니다.
        if (typeof ResizeObserver !== 'undefined') {
          const observer = new ResizeObserver(() => map.relayout());
          observer.observe(container);
          cleanups.push(() => observer.disconnect());
        }

        setMapStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setMapStatus('error');
      });

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
      const maps = window.kakao?.maps;
      if (maps) {
        markerCacheRef.current.forEach(({ marker, handler }) => maps.event.removeListener(marker, 'click', handler));
      }
      markerCacheRef.current.forEach(({ marker }) => marker.setMap(null));
      markerCacheRef.current.clear();
      pinImageCacheRef.current.clear();
      clustererRef.current?.clear();
      clustererRef.current = null;
      mapRef.current = null;
      if (containerRef.current) containerRef.current.innerHTML = '';
    };
  }, [spots.length]);

  // ---- 필터 결과에 맞춰 마커 갱신 (바뀐 마커만 반영) ----
  // 필터를 바꿀 때마다 마커 수천 개를 지우고 다시 만들면 버벅이므로,
  // 이미 올라가 있는 마커는 그대로 두고 "새로 보여야 할 것"만 추가, "더는 안 보여야 할 것"만 삭제합니다.
  useEffect(() => {
    const maps = window.kakao?.maps;
    const clusterer = clustererRef.current;
    if (mapStatus !== 'ready' || !maps || !clusterer) return;

    const cache = markerCacheRef.current;
    const imageCache = pinImageCacheRef.current;
    const wanted = new Set<string>();
    const toAdd: kakao.maps.Marker[] = [];
    const toRemove: kakao.maps.Marker[] = [];

    const dropEntry = (id: string, entry: MarkerEntry) => {
      maps.event.removeListener(entry.marker, 'click', entry.handler);
      toRemove.push(entry.marker);
      cache.delete(id);
    };

    const pinImage = (color: string): kakao.maps.MarkerImage => {
      let image = imageCache.get(color);
      if (!image) {
        image = new maps.MarkerImage(pinImageSrc(color), new maps.Size(30, 40), { offset: new maps.Point(15, 39) });
        imageCache.set(color, image);
      }
      return image;
    };

    for (const spot of filtered) {
      wanted.add(spot.id);
      const closed = today !== null && isClosedToday(spot.closedDays, today);
      const existing = cache.get(spot.id);
      if (existing) {
        if (existing.closed === closed) continue; // 이미 같은 모양으로 올라가 있음
        dropEntry(spot.id, existing); // 오늘 요일이 정해져 회색/원래 색이 바뀐 핀만 다시 만듭니다
      }

      const marker = new maps.Marker({
        position: new maps.LatLng(spot.lat, spot.lng),
        image: pinImage(closed ? CLOSED_PIN_COLOR : spot.color),
        title: spot.name,
        clickable: true,
      });
      const handler = () => {
        setSelectedId(spot.id);
        mapRef.current?.panTo(new maps.LatLng(spot.lat, spot.lng));
      };
      maps.event.addListener(marker, 'click', handler);
      cache.set(spot.id, { marker, handler, closed });
      toAdd.push(marker);
    }

    for (const [id, entry] of [...cache.entries()]) {
      if (!wanted.has(id)) dropEntry(id, entry);
    }

    // nodraw=true 로 모아서 반영하고, 마지막에 한 번만 다시 그립니다.
    if (toRemove.length > 0) clusterer.removeMarkers(toRemove, true);
    if (toAdd.length > 0) clusterer.addMarkers(toAdd, true);
    if (toRemove.length > 0 || toAdd.length > 0) clusterer.redraw();
  }, [filtered, mapStatus, today]);

  // ---- 필터가 바뀌면 보이는 스팟에 맞게 화면 맞춤 (핀 선택만으로는 다시 맞추지 않음) ----
  // 스팟이 수천 개여도 비용이 일정하도록 id 목록을 이어 붙이지 않고, 필터 값과 결과 개수로 키를 만듭니다.
  const fitKey = useMemo(
    () =>
      [
        format,
        onlyOpen && today !== null ? 'open' : 'all',
        radiusActive && userPos ? `${radius}:${userPos.lat.toFixed(4)},${userPos.lng.toFixed(4)}` : 'x',
        filtered.length,
      ].join('|'),
    [format, onlyOpen, today, radiusActive, radius, userPos, filtered.length],
  );
  const latest = useRef({ filtered, userPos, radius, radiusActive });
  useEffect(() => {
    latest.current = { filtered, userPos, radius, radiusActive };
  });

  useEffect(() => {
    const maps = window.kakao?.maps;
    const map = mapRef.current;
    if (mapStatus !== 'ready' || !maps || !map) return;
    const { filtered: list, userPos: me, radius: r, radiusActive: active } = latest.current;

    const bounds = new maps.LatLngBounds();
    if (active && me && r !== 'all') {
      // 반경 안을 모두 보여주는 사각형 (위도 1도 ≈ 111km)
      const dLat = r / 111;
      const dLng = r / (111 * Math.max(0.2, Math.cos((me.lat * Math.PI) / 180)));
      bounds.extend(new maps.LatLng(me.lat - dLat, me.lng - dLng));
      bounds.extend(new maps.LatLng(me.lat + dLat, me.lng + dLng));
      map.setBounds(bounds, 24, 24, 24, 24);
      return;
    }
    if (list.length === 0) return;
    if (list.length === 1) {
      map.setCenter(new maps.LatLng(list[0].lat, list[0].lng));
      map.setLevel(5);
      return;
    }
    list.forEach((spot) => bounds.extend(new maps.LatLng(spot.lat, spot.lng)));
    map.setBounds(bounds, 48, 48, 48, 48);
  }, [fitKey, mapStatus]);

  // ---- 내 위치 점 + 위치를 받으면 그 위치로 이동 ----
  useEffect(() => {
    const maps = window.kakao?.maps;
    const map = mapRef.current;
    if (mapStatus !== 'ready' || !maps || !map || !userPos) return;

    const dot = document.createElement('div');
    dot.className = USER_DOT_CLASS;
    dot.setAttribute('role', 'img');
    dot.setAttribute('aria-label', t.mapUserLocationLabel);
    dot.title = t.mapUserLocationLabel;
    dot.style.cssText =
      'width:18px;height:18px;border-radius:50%;background:#2563eb;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(37,99,235,0.25);';

    const position = new maps.LatLng(userPos.lat, userPos.lng);
    const overlay = new maps.CustomOverlay({ position, content: dot, xAnchor: 0.5, yAnchor: 0.5, zIndex: 10 });
    overlay.setMap(map);

    // 반경 필터가 켜져 있으면 위의 화면 맞춤 효과가 이동을 맡고, 아니면 여기서 내 위치로 이동합니다.
    if (!latest.current.radiusActive) {
      map.setCenter(position);
      map.setLevel(7);
    }
    return () => overlay.setMap(null);
  }, [userPos, mapStatus, t.mapUserLocationLabel]);

  const locate = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGeoState('unsupported');
      return;
    }
    setGeoState('locating');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserPos({ lat: position.coords.latitude, lng: position.coords.longitude });
        setGeoState('ok');
      },
      (error) => {
        setGeoState(error.code === error.PERMISSION_DENIED ? 'denied' : 'failed');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  const geoMessage =
    geoState === 'denied'
      ? t.mapLocDenied
      : geoState === 'unsupported'
        ? t.mapLocUnsupported
        : geoState === 'failed'
          ? t.mapLocFailed
          : null;

  // ---- 지도에 올릴 스팟이 하나도 없을 때 ----
  if (spots.length === 0) {
    return (
      <div
        role="status"
        className="flex min-h-48 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center"
      >
        <p className="text-sm font-bold text-slate-700">{t.mapNoCoordsTitle}</p>
        <p className="max-w-md text-sm text-slate-600">{t.mapNoCoordsBody}</p>
      </div>
    );
  }

  const fallbackTitle = t.mapNoKeyTitle;
  const fallbackBody = KAKAO_APP_KEY === '' ? t.mapNoKeyBody : t.mapLoadError;

  return (
    <div>
      {/* 필터 툴바 */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3">
        <div role="group" aria-label={t.mapFilterFormat} className="flex flex-wrap gap-1.5">
          {FORMAT_FILTERS.map((option) => {
            const active = format === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => setFormat(option)}
                className={`min-h-9 rounded-full px-3.5 text-xs font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                  active ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {formatLabel(t, option)}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={locate}
            disabled={geoState === 'locating'}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-blue-600 px-3.5 text-xs font-bold text-white hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-60"
          >
            {geoState === 'locating' ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <Crosshair size={14} aria-hidden="true" />
            )}
            {geoState === 'locating' ? t.mapLocating : t.mapMyLocation}
          </button>

          <div role="group" aria-label={t.mapRadius} className="flex items-center gap-1">
            <span className="mr-0.5 text-xs font-bold text-slate-500">{t.mapRadius}</span>
            {RADIUS_OPTIONS.map((option) => {
              const active = radius === option;
              return (
                <button
                  key={String(option)}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRadius(option)}
                  className={`min-h-9 rounded-full px-3 text-xs font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                    active ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {option === 'all' ? t.mapRadiusAll : `${option}km`}
                </button>
              );
            })}
          </div>
        </div>

        {/* 오늘 영업 중만 보기 (스위치) */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p id="map-only-open-label" className="text-sm font-bold text-slate-800">
              {t.mapOnlyOpen}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">{t.mapOnlyOpenNote}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={onlyOpen}
            aria-labelledby="map-only-open-label"
            onClick={() => setOnlyOpen((value) => !value)}
            className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 ${
              onlyOpen ? 'bg-emerald-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                onlyOpen ? 'translate-x-5' : 'translate-x-0'
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        {radius !== 'all' && userPos === null ? (
          <p className="text-xs font-semibold text-amber-700">{t.mapRadiusNeedsLocation}</p>
        ) : null}
        {geoMessage ? (
          <p role="alert" className="text-xs font-semibold text-rose-700">
            {geoMessage}
          </p>
        ) : null}
        <p className="text-[11px] text-slate-400">{t.mapLocPrivacy}</p>
      </div>

      <p role="status" aria-live="polite" className="mt-3 text-xs font-bold text-slate-500">
        {t.mapResultCount.replace('{n}', String(filtered.length))}
      </p>

      {mapAvailable ? (
        <div className="relative mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
          <div
            ref={containerRef}
            role="region"
            aria-label={t.mapPageTitle}
            className="h-[62dvh] min-h-[22rem] w-full"
          />

          {mapStatus === 'loading' ? (
            <p
              role="status"
              className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-slate-500"
            >
              {t.mapLoading}
            </p>
          ) : null}

          {mapStatus === 'ready' && filtered.length === 0 ? (
            <p
              role="status"
              className="pointer-events-none absolute inset-x-4 top-4 rounded-xl bg-white/95 px-3 py-2 text-center text-sm font-semibold text-slate-700 shadow"
            >
              {t.mapNoneMatch}
            </p>
          ) : null}

          {/* 핀 클릭 하단 미니 카드 */}
          {selected ? (
            <section
              aria-label={t.mapSelectedCard}
              className="absolute inset-x-3 bottom-3 z-10 mx-auto max-w-md rounded-2xl bg-white p-3 shadow-xl ring-1 ring-slate-200"
            >
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label={t.close}
                className="absolute right-2 top-2 rounded-full p-1.5 text-slate-500 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
              >
                <X size={16} aria-hidden="true" />
              </button>
              <div className="flex items-start gap-2 pr-7">
                <MapPin size={18} className="mt-0.5 shrink-0 text-slate-500" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-base font-extrabold leading-snug">{selected.name}</p>
                  <p className="truncate text-sm text-slate-600">{selected.workTitle}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {selected.publicData ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                        {t.dataTierPublicBadge}
                      </span>
                    ) : null}
                    {selectedClosedToday ? (
                      <span className="rounded-full bg-red-600 px-2.5 py-1 text-xs font-extrabold text-white">
                        {t.closedToday}
                      </span>
                    ) : null}
                    {selectedClosedWeekly ? (
                      <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-800">
                        {selectedClosedWeekly}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
              <Link
                href={withPreview(`/${lang}/walks/${selected.walkSlug}`, preview)}
                className="mt-3 flex min-h-11 items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-bold text-white active:bg-slate-700"
              >
                {t.mapGoCourse}
              </Link>
            </section>
          ) : null}
        </div>
      ) : (
        <div className="mt-2">
          <div
            role="status"
            className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center"
          >
            <p className="text-sm font-bold text-slate-700">{fallbackTitle}</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">{fallbackBody}</p>
          </div>

          <h2 className="mt-4 text-sm font-extrabold text-slate-700">{t.mapFallbackListTitle}</h2>
          {filtered.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600">{t.mapNoneMatch}</p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
              {filtered.slice(0, fallbackLimit).map((spot) => (
                <li key={spot.id}>
                  <Link
                    href={withPreview(`/${lang}/walks/${spot.walkSlug}`, preview)}
                    className="flex min-h-11 flex-col justify-center px-4 py-2.5 hover:bg-slate-50 focus:outline-none focus-visible:bg-slate-100"
                  >
                    <span className="text-sm font-bold">{spot.name}</span>
                    <span className="text-xs text-slate-500">{spot.workTitle}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {filtered.length > fallbackLimit ? (
            <div className="mt-4 flex flex-col items-center gap-2">
              <p role="status" aria-live="polite" className="text-xs font-semibold text-slate-500">
                {t.loadMoreStatus
                  .replace('{shown}', String(fallbackLimit))
                  .replace('{total}', String(filtered.length))}
              </p>
              <button
                type="button"
                onClick={() => setFallbackLimit((current) => current + FALLBACK_PAGE_SIZE)}
                className="min-h-11 rounded-full border border-slate-300 bg-white px-6 text-sm font-bold text-slate-800 hover:border-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                {t.loadMore}
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
