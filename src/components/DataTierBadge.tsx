import { getDictionary, type Locale } from '@/lib/i18n';
import type { DataTier } from '@/lib/schema';

interface DataTierBadgeProps {
  tier: DataTier;
  lang: Locale;
  className?: string;
}

/**
 * 데이터 등급 배지. 공공데이터 기반 자동 생성 코스(PUBLIC_DATA)에만 "공공데이터 기반 · 현장 미검수"를 표시하고,
 * 사람이 검수한 코스(CURATED)에는 아무것도 그리지 않습니다.
 */
export default function DataTierBadge({ tier, lang, className = '' }: DataTierBadgeProps) {
  if (tier !== 'PUBLIC_DATA') return null;
  const t = getDictionary(lang);
  return (
    <span
      className={`inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 ${className}`}
    >
      {t.dataTierPublicBadge}
    </span>
  );
}
