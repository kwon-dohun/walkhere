'use client';

import { useMemo, useState } from 'react';
import { COURSE_FORMATS, type CourseFormat, type WalkWithRelations } from '@/lib/schema';
import { getDictionary, type Dict, type Locale } from '@/lib/i18n';
import { collectRegionChips, getRegionChip } from '@/lib/walk-meta';
import WalkCard from './WalkCard';

interface WalkExplorerProps {
  walks: WalkWithRelations[];
  lang: Locale;
  preview?: boolean;
}

function formatChipLabel(t: Dict, format: CourseFormat): string {
  switch (format) {
    case 'TRANSIT_MINI':
      return t.courseFormatTransit;
    case 'DRIVE_DAY_TRIP':
      return t.courseFormatDrive;
    default:
      return t.courseFormatWalk;
  }
}

interface ChipProps {
  active: boolean;
  onClick: () => void;
  children: string;
}

function Chip({ active, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
        active
          ? 'border-slate-900 bg-slate-900 text-white'
          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
      }`}
    >
      {children}
    </button>
  );
}

/**
 * 한 줄 가로 스크롤 퀵 필터(전체 / 코스 형식 / 지역) + 코스 카드 그리드.
 * "전체"를 누르면 형식·지역 필터가 모두 해제됩니다.
 */
export default function WalkExplorer({ walks, lang, preview = false }: WalkExplorerProps) {
  const t = getDictionary(lang);
  const [format, setFormat] = useState<CourseFormat | null>(null);
  const [region, setRegion] = useState<string | null>(null);

  const regionChips = useMemo(() => collectRegionChips(walks, lang), [walks, lang]);

  const filtered = useMemo(
    () =>
      walks.filter((walk) => {
        if (format !== null && walk.course_format !== format) return false;
        if (region !== null && getRegionChip(walk, lang).key !== region) return false;
        return true;
      }),
    [walks, format, region, lang],
  );

  const noFilter = format === null && region === null;

  function reset() {
    setFormat(null);
    setRegion(null);
  }

  return (
    <section aria-label={t.allWalksTitle} className="mt-8">
      <div className="sticky top-14 z-30 -mx-4 bg-slate-50/90 px-4 py-2 backdrop-blur">
        <div
          role="group"
          aria-label={t.filterBarLabel}
          className="no-scrollbar flex items-center gap-2 overflow-x-auto"
        >
          <Chip active={noFilter} onClick={reset}>
            {t.filterAll}
          </Chip>
          {COURSE_FORMATS.map((value) => (
            <Chip
              key={value}
              active={format === value}
              onClick={() => setFormat((current) => (current === value ? null : value))}
            >
              {formatChipLabel(t, value)}
            </Chip>
          ))}
          <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-slate-300" />
          {regionChips.map((chip) => (
            <Chip
              key={chip.key}
              active={region === chip.key}
              onClick={() => setRegion((current) => (current === chip.key ? null : chip.key))}
            >
              {chip.label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="mb-3 mt-4 flex items-baseline justify-between">
        <h2 className="text-xl font-black tracking-tight">{t.allWalksTitle}</h2>
        <p className="text-sm font-semibold text-slate-500">
          {filtered.length} {t.courseCount}
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">{t.noResults}</p>
          <button
            type="button"
            onClick={reset}
            className="mt-4 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            {t.resetFilters}
          </button>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((walk) => (
            <li key={walk.id}>
              <WalkCard walk={walk} lang={lang} preview={preview} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
