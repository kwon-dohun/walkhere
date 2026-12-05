'use client';

import { Crosshair, Loader2, MapPin, X } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatClosedDays, getKstDayCode, isClosedToday } from '@/lib/closed-days';
import { distanceKm } from '@/lib/geo';
import { getDictionary, type Locale } from '@/lib/i18n';
import { KAKAO_APP_KEY, loadKakaoSdk } from '@/lib/kakao-sdk';
import type { MapSpot } from '@/lib/map-spots';
import { withPreview } from '@/lib/preview';
import type { CourseFormat, DayCode } from '@/lib/schema';

interface GlobalMapViewProps {
  /** 서버에서 만든 지도용 스팟 (유효 좌표가 있는 것만, 공개 코스 / preview 시 초안 포함) */
  spots: MapSpot[];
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

/** 작품 대표색으로 칠한 핀 이미지(SVG data URI). 오늘 휴무인 핀은 회색으로 흐리게 보여줍니다. */
function pinImageSrc(color: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="40" viewBox="0 0 30 40">` +
    `<path d="M15 39C15 39 2 24 2 14a13 13 0 0 1 26 0c0 10-13 25-13 25z" fill="${color}" stroke="#ffffff" stroke-width="2"/>` +
    `<circle cx="15" cy="14" r="5" fill="#ffffff"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function formatLabel(t: ReturnType<typeof getDictionary>, format: FormatFilter): string {
  switch (format) {
    case 'WALK':
      return t.courseFormatWalk;
    case 'TRANSIT_MINI':
      return t.courseFormatTransit;
    case 'DRIVE_DAY_TRIP':
      return t.courseFormatDrive;
    default:
      return t.mapFormatAll;
  }
}

const FORMAT_FILTERS: readonly FormatFilter[] = ['ALL', 'WALK', 'TRANSIT_MINI', 'DRIVE_DAY_TRIP'];

/**
 * "내 주변 성지" 통합 지도.
 * - 카카오맵 MarkerClusterer 로 모든 스팟 핀을 묶어 보여줍니다 (줌아웃 시 자동 클러스터링).
 * - [내 위치] + 반경(5km / 20km / 전체), [오늘 영업 중만 보기](KST), 코스 형식 필터.
 * - 핀을 누르면 하단에 스팟명 / 작품명 / 오늘 휴무 여부 / [코스 보러가기] 미니 카드가 뜹니다.
 * - 앱 키가 없거나 SDK 로딩에 실패해도 에러 없이 안내와 스팟 목록을 보여줍니다.
 * - 내 위치는 브라우저 안에서 거리 계산에만 쓰고 서버로 보내지 않습니다.
 */
export default function GlobalMapView({ spots, lang, preview }: GlobalMapViewProps) {
  const t = getDictionary(lang);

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

        // 클러스터 원: 개수가 많을수록 크고 진하게 (calculator 경계 10 / 30)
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
          calculator: [10, 30],
          styles: [
            { ...clusterBase, width: '40px', height: '40px', lineHeight: '36px', background: 'rgba(15,118,110,0.92)', fontSize: '14px' },
            { ...clusterBase, width: '50px', height: '50px', lineHeight: '46px', background: 'rgba(19,78,74,0.94)', fontSize: '15px' },
            { ...clusterBase, width: '60px', height: '60px', lineHeight: '56px', background: 'rgba(4,47,46,0.96)', fontSize: '16px' },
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
      clustererRef.current?.clear();
      clustererRef.current = null;
      mapRef.current = null;
      if (containerRef.current) containerRef.current.innerHTML = '';
    };
  }, [spots.length]);

  // ---- 필터 결과에 맞춰 마커 갱신 ----
  useEffect(() => {
    const maps = window.kakao?.maps;
    const clusterer = clustererRef.current;
    if (mapStatus !== 'ready' || !maps || !clusterer) return;

    const listeners: Array<{ marker: kakao.maps.Marker; handler: () => void }> = [];
    const markers = filtered.map((spot) => {
      const closed = today !== null && isClosedToday(spot.closedDays, today);
      const marker = new maps.Marker({
        position: new maps.LatLng(spot.lat, spot.lng),
        image: new maps.MarkerImage(pinImageSrc(closed ? '#94a3b8' : spot.color), new maps.Size(30, 40), {
          offset: new maps.Point(15, 39),
        }),
        title: spot.name,
        clickable: true,
      });
      const handler = () => {
        setSelectedId(spot.id);
        mapRef.current?.panTo(new maps.LatLng(spot.lat, spot.lng));
      };
      maps.event.addListener(marker, 'click', handler);
      listeners.push({ marker, handler });
      return marker;
    });

    clusterer.clear();
    clusterer.addMarkers(markers);

    return () => {
      listeners.forEach(({ marker, handler }) => maps.event.removeListener(marker, 'click', handler));
      clusterer.clear();
      markers.forEach((marker) => marker.setMap(null));
    };
  }, [filtered, mapStatus, today]);

  // ---- 필터가 바뀌면 보이는 스팟에 맞게 화면 맞춤 (핀 선택만으로는 다시 맞추지 않음) ----
  const fitKey = useMemo(
    () =>
      `${filtered.map((spot) => spot.id).join(',')}|${
        radiusActive && userPos ? `${radius}:${userPos.lat.toFixed(4)},${userPos.lng.toFixed(4)}` : 'x'
      }`,
    [filtered, radiusActive, radius, userPos],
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
              {filtered.map((spot) => (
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
        </div>
      )}
    </div>
  );
}
