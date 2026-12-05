'use client';

import { useEffect, useRef, useState } from 'react';
import { getDictionary, type Locale } from '@/lib/i18n';
import { KAKAO_APP_KEY, loadKakaoSdk } from '@/lib/kakao-sdk';
import { SHEET_HEIGHT_DVH, SHEET_SNAP_POINTS } from '@/lib/sheet';
import { focusSpotCard } from '@/lib/spot-focus';

export interface MapPoint {
  id: string;
  /** 스팟 순서 번호 (핀에 표시, 스팟 카드 id="spot-{order}" 와 연결) */
  order: number;
  name: string;
  lat: number;
  lng: number;
}

interface WalkMapProps {
  /** 검증된 위경도를 가진 스팟만 전달하세요 (order_index 순) */
  points: MapPoint[];
  lang: Locale;
  /**
   * 핀 클릭 핸들러. 넘기면 핀을 눌렀을 때 말풍선 대신 이 함수만 호출합니다
   * (코스 상세에서 바텀시트를 올리고 해당 스팟 카드로 스크롤하는 데 사용).
   */
  onSelectSpot?: (order: number) => void;
  /** true 면 부모 요소를 꽉 채웁니다(높이 100%, 테두리/모서리 없음). 코스 상세 전체 화면 지도용 */
  fill?: boolean;
  /** true 면 모바일에서 아래쪽 바텀시트(첫 스냅 높이)에 가려지지 않도록 지도 영역에 여백을 둡니다 */
  reserveSheet?: boolean;
  /**
   * 스팟을 순서대로 잇는 선(Polyline)을 그릴지 여부. 기본 true.
   * 촬영지 모음(SPOT_COLLECTION)처럼 동선이 없는 코스는 false 로 두어 핀만 표시합니다.
   */
  connectLine?: boolean;
}

interface FallbackProps {
  title?: string;
  body: string;
  /** 전체 화면 지도 모드: 바텀시트에 가리지 않게 위쪽에 안내를 보여줍니다 */
  fill?: boolean;
}

function MapFallback({ title, body, fill = false }: FallbackProps) {
  return (
    <div
      role="status"
      className={
        fill
          ? 'flex h-full w-full flex-col items-center justify-start gap-1 bg-slate-100 px-6 pt-16 text-center'
          : 'flex min-h-40 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center'
      }
    >
      {title ? <p className="text-sm font-bold text-slate-700">{title}</p> : null}
      <p className="max-w-md text-sm text-slate-600">{body}</p>
    </div>
  );
}

type MapStatus = 'loading' | 'ready' | 'error';

/**
 * 카카오맵 JS SDK 지도.
 * - 번호가 적힌 커스텀 오버레이 핀, (connectLine 일 때만) 순서대로 이어지는 Polyline, LatLngBounds 자동 줌
 * - 핀 클릭: 말풍선(InfoWindow) 표시 + 해당 스팟 카드 강조
 * - 앱 키가 없거나 좌표가 0개이면 에러 없이 안내 UI 를 보여줍니다.
 */
export default function WalkMap({
  points,
  lang,
  onSelectSpot,
  fill = false,
  reserveSheet = false,
  connectLine = true,
}: WalkMapProps) {
  const t = getDictionary(lang);
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<MapStatus>('loading');
  // 핸들러가 바뀔 때마다 지도를 다시 만들지 않도록 ref 로 들고 있습니다.
  const onSelectRef = useRef(onSelectSpot);
  useEffect(() => {
    onSelectRef.current = onSelectSpot;
  }, [onSelectSpot]);
  const pointsKey = JSON.stringify(points);

  const unavailable = KAKAO_APP_KEY === '' ? 'nokey' : points.length === 0 ? 'empty' : null;

  useEffect(() => {
    if (unavailable !== null) return;

    let cancelled = false;
    const cleanups: Array<() => void> = [];
    setStatus('loading');

    loadKakaoSdk(KAKAO_APP_KEY)
      .then(() => {
        const container = containerRef.current;
        const maps = window.kakao?.maps;
        if (cancelled || !container || !maps) return;

        const positions = points.map((p) => new maps.LatLng(p.lat, p.lng));
        const map = new maps.Map(container, { center: positions[0], level: 4 });
        // 페이지 스크롤을 가로채지 않도록 휠 줌은 끄고, 확대/축소 버튼을 제공합니다.
        map.setZoomable(false);
        map.addControl(new maps.ZoomControl(), fill ? maps.ControlPosition.TOPRIGHT : maps.ControlPosition.RIGHT);

        const infoWindow = new maps.InfoWindow({ removable: true, zIndex: 5 });
        cleanups.push(() => infoWindow.close());

        const openInfo = (point: MapPoint, position: kakao.maps.LatLng) => {
          const box = document.createElement('div');
          box.className = 'walkhere-infowindow';

          const title = document.createElement('strong');
          title.textContent = `${point.order}. ${point.name}`;
          box.appendChild(title);

          const cardButton = document.createElement('button');
          cardButton.type = 'button';
          cardButton.textContent = t.viewSpotCard;
          cardButton.addEventListener('click', () => focusSpotCard(point.order, true));
          box.appendChild(cardButton);

          infoWindow.setContent(box);
          infoWindow.setPosition(position);
          infoWindow.open(map);
        };

        const bounds = new maps.LatLngBounds();
        points.forEach((point, index) => {
          const position = positions[index];
          bounds.extend(position);

          const pin = document.createElement('button');
          pin.type = 'button';
          pin.className = 'walkhere-pin';
          pin.textContent = String(point.order);
          pin.title = point.name;
          pin.setAttribute('aria-label', `${point.order}. ${point.name}`);
          pin.addEventListener('click', () => {
            const handler = onSelectRef.current;
            if (handler) {
              handler(point.order);
              return;
            }
            openInfo(point, position);
            focusSpotCard(point.order, false);
          });

          const overlay = new maps.CustomOverlay({
            position,
            content: pin,
            xAnchor: 0.5,
            yAnchor: 0.5,
            zIndex: 3,
            clickable: true,
          });
          overlay.setMap(map);
          cleanups.push(() => overlay.setMap(null));
        });

        if (positions.length > 1) {
          // 동선이 있는 코스만 핀을 순서대로 이어 줍니다. 촬영지 모음은 핀만 보여줍니다.
          if (connectLine) {
            const line = new maps.Polyline({
              path: positions,
              strokeWeight: 4,
              strokeColor: '#0f766e',
              strokeOpacity: 0.85,
              strokeStyle: 'solid',
              zIndex: 1,
            });
            line.setMap(map);
            cleanups.push(() => line.setMap(null));
          }
          // 모바일 코스 상세: 첫 스냅(35%)의 바텀시트가 가리는 만큼 아래쪽 여백을 더 둡니다.
          const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
          const bottom =
            reserveSheet && !isDesktop
              ? Math.round(window.innerHeight * SHEET_SNAP_POINTS[0] * (SHEET_HEIGHT_DVH / 100)) + 24
              : 48;
          map.setBounds(bounds, 48, 48, bottom, 48);
        } else {
          map.setCenter(positions[0]);
          map.setLevel(3);
        }

        // 컨테이너 크기가 바뀌면(회전, 데스크톱 분할 등) 지도를 다시 배치합니다.
        if (typeof ResizeObserver !== 'undefined') {
          const observer = new ResizeObserver(() => map.relayout());
          observer.observe(container);
          cleanups.push(() => observer.disconnect());
        }

        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
      if (containerRef.current) containerRef.current.innerHTML = '';
    };
    // points 는 pointsKey 로 비교합니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointsKey, unavailable, fill, reserveSheet, connectLine]);

  if (unavailable === 'nokey') {
    return <MapFallback title={t.mapNoKeyTitle} body={t.mapNoKeyBody} fill={fill} />;
  }
  if (unavailable === 'empty') {
    return <MapFallback body={t.mapEmpty} fill={fill} />;
  }
  if (status === 'error') {
    return <MapFallback title={t.mapNoKeyTitle} body={t.mapLoadError} fill={fill} />;
  }

  return (
    <div className={fill ? 'h-full w-full' : undefined}>
      <div className={fill ? 'relative h-full w-full' : 'relative'}>
        <div
          ref={containerRef}
          role="region"
          aria-label={t.mapTitle}
          className={
            fill
              ? 'h-full w-full bg-slate-100'
              : 'h-72 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-96'
          }
        />
        {status === 'loading' ? (
          <p
            role="status"
            className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-slate-500"
          >
            {t.mapLoading}
          </p>
        ) : null}
      </div>
      {fill ? null : <p className="mt-2 text-xs text-slate-500">{t.mapPinHint}</p>}
    </div>
  );
}
