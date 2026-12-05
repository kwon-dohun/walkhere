import { KOREA_POLYGONS } from '@/lib/korea-outline';
import type { Pin } from '@/lib/pins';

// 경도 125.9~129.7, 위도 33~38.7 을 100 높이로 맞춥니다 (경도는 위도 36° 기준 cos 보정).
const SCALE = 100 / 5.7;
const K = Math.cos((36 * Math.PI) / 180);
const x = (lng: number) => (lng - 125.9) * K * SCALE;
const y = (lat: number) => (38.7 - lat) * SCALE;
const WIDTH = 3.8 * K * SCALE;

const OUTLINE = KOREA_POLYGONS.map((poly) => poly.map(([lng, lat]) => `${x(lng).toFixed(1)},${y(lat).toFixed(1)}`).join(' '));

/** 한반도 윤곽 위에 스팟 위치를 찍는 장식용 지도. 훅이 없어 서버·클라이언트 어디서든 씁니다. */
export default function KoreaMap({ pins, className = '' }: { pins: Pin[]; className?: string }) {
  return (
    <svg viewBox={`0 0 ${WIDTH.toFixed(1)} 100`} aria-hidden="true" className={className}>
      {OUTLINE.map((points, i) => (
        <polygon key={i} points={points} fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" strokeLinejoin="round" />
      ))}
      {pins.map(([lat, lng], i) => (
        <g key={i}>
          <circle cx={x(lng).toFixed(1)} cy={y(lat).toFixed(1)} r="4.5" fill="rgba(255,255,255,0.3)" />
          <circle cx={x(lng).toFixed(1)} cy={y(lat).toFixed(1)} r="1.8" fill="#fff" />
        </g>
      ))}
    </svg>
  );
}
