'use client';

import { Bookmark } from 'lucide-react';
import { getDictionary, type Locale } from '@/lib/i18n';
import { useSavedWalks } from '@/lib/saved-walks';

interface BookmarkButtonProps {
  walkId: string;
  lang: Locale;
  /** overlay: 커버 위에 얹는 흰 원형 버튼 / plain: 헤더용 투명 버튼 */
  variant?: 'overlay' | 'plain';
  className?: string;
}

/** 코스 저장(북마크) 토글. localStorage 값은 마운트 후에 반영되어 하이드레이션 불일치가 없습니다. */
export default function BookmarkButton({ walkId, lang, variant = 'overlay', className = '' }: BookmarkButtonProps) {
  const t = getDictionary(lang);
  const { isSaved, toggle } = useSavedWalks();
  const saved = isSaved(walkId);
  const label = saved ? t.unsaveWalk : t.saveWalk;

  const base =
    variant === 'overlay'
      ? 'bg-white/90 text-slate-800 shadow-sm backdrop-blur hover:bg-white'
      : 'text-slate-700 hover:bg-slate-100';

  return (
    <button
      type="button"
      onClick={() => toggle(walkId)}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${base} ${className}`}
    >
      <Bookmark
        size={20}
        strokeWidth={2}
        aria-hidden="true"
        className={saved ? 'text-rose-500' : undefined}
        fill={saved ? 'currentColor' : 'none'}
      />
    </button>
  );
}
