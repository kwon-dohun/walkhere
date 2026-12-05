import { Film, Tv } from 'lucide-react';
import type { ReactNode } from 'react';
import { getThemeGradient } from '@/lib/theme';

interface ThemeCoverProps {
  /** works.theme_color (#rrggbb) 또는 null */
  themeColor: string | null;
  /** 대표색이 없을 때 색을 정하는 seed (slug) */
  seed: string;
  mediaType: 'drama' | 'movie';
  className?: string;
  children?: ReactNode;
}

/**
 * 공식 스틸컷/포스터 없이 작품 대표색 그라데이션 + 큰 아이콘 워터마크로 만드는 커버.
 * 서버/클라이언트 어디서든 쓸 수 있도록 훅을 쓰지 않습니다.
 */
export default function ThemeCover({ themeColor, seed, mediaType, className = '', children }: ThemeCoverProps) {
  const { background } = getThemeGradient(themeColor, seed);
  const Icon = mediaType === 'movie' ? Film : Tv;

  return (
    <div className={`relative isolate overflow-hidden ${className}`} style={{ background }}>
      <Icon
        aria-hidden="true"
        strokeWidth={1}
        className="pointer-events-none absolute -bottom-6 -right-4 -z-10 h-40 w-40 text-white/10"
      />
      {children}
    </div>
  );
}
