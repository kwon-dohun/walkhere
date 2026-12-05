import { Film, Tv } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Pin } from '@/lib/pins';
import { getThemeGradient } from '@/lib/theme';
import KoreaMap from './KoreaMap';

interface ThemeCoverProps {
  /** works.theme_color (#rrggbb) 또는 null */
  themeColor: string | null;
  /** 대표색이 없을 때 색을 정하는 seed (slug) */
  seed: string;
  mediaType: 'drama' | 'movie';
  /** 스팟 위치 점. 있으면 아이콘 워터마크 대신 한반도 지도를 깝니다 */
  pins?: Pin[];
  /** 한국관광공사 장소 사진(공공누리 1유형). 있으면 지도 대신 사진을 깝니다 */
  photo?: string | null;
  className?: string;
  children?: ReactNode;
}

/**
 * 공식 스틸컷/포스터 없이 작품 대표색 그라데이션 + 큰 아이콘 워터마크로 만드는 커버.
 * 서버/클라이언트 어디서든 쓸 수 있도록 훅을 쓰지 않습니다.
 */
export default function ThemeCover({ themeColor, seed, mediaType, pins, photo, className = '', children }: ThemeCoverProps) {
  const { background } = getThemeGradient(themeColor, seed);
  const Icon = mediaType === 'movie' ? Film : Tv;

  return (
    <div className={`relative isolate overflow-hidden ${className}`} style={{ background }}>
      {photo ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover" />
          <span aria-hidden="true" className="absolute inset-0 -z-10 bg-black/35" />
          <span className="absolute bottom-1 right-2 text-[9px] font-medium text-white/70">사진 © 한국관광공사</span>
        </>
      ) : pins && pins.length > 0 ? (
        <KoreaMap pins={pins} className="pointer-events-none absolute inset-y-3 right-14 -z-10 h-[calc(100%-1.5rem)] w-auto" />
      ) : (
        <Icon
          aria-hidden="true"
          strokeWidth={1}
          className="pointer-events-none absolute -bottom-6 -right-4 -z-10 h-40 w-40 text-white/10"
        />
      )}
      {children}
    </div>
  );
}
