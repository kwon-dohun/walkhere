import { getDictionary, type Dict, type Locale } from '@/lib/i18n';
import type { CourseFormat } from '@/lib/schema';

interface CourseFormatBadgeProps {
  format: CourseFormat;
  lang: Locale;
  className?: string;
}

function formatLabel(t: Dict, format: CourseFormat): string {
  switch (format) {
    case 'TRANSIT_MINI':
      return t.courseFormatTransit;
    case 'DRIVE_DAY_TRIP':
      return t.courseFormatDrive;
    default:
      return t.courseFormatWalk;
  }
}

function formatClass(format: CourseFormat): string {
  switch (format) {
    case 'TRANSIT_MINI':
      return 'bg-sky-100 text-sky-800';
    case 'DRIVE_DAY_TRIP':
      return 'bg-violet-100 text-violet-800';
    default:
      return 'bg-emerald-100 text-emerald-800';
  }
}

/** 코스 형식 배지: 도보 코스 / 지하철+도보 / 차량 당일치기 (Walking Tour / Transit Mini / Day Drive) */
export default function CourseFormatBadge({ format, lang, className = '' }: CourseFormatBadgeProps) {
  const t = getDictionary(lang);
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${formatClass(format)} ${className}`}
    >
      {formatLabel(t, format)}
    </span>
  );
}
