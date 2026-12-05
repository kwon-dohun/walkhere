'use client';

import { useMemo, useState } from 'react';
import { courseFormatLabel } from '@/lib/course-format';
import { getDictionary, type Locale } from '@/lib/i18n';
import { COURSE_FORMATS, type CourseFormat } from '@/lib/schema';
import { collectRegionChips, getRegionChip } from '@/lib/walk-meta';
import type { WalkListItem } from '@/lib/walk-list';
import WalkCard from './WalkCard';

interface WalkExplorerProps {
  walks: WalkListItem[];
  lang: Locale;
  preview?: boolean;
}

/** 처음 보여주는 카드 수, 그리고 [더 보기]를 누를 때마다 늘어나는 카드 수 */
const PAGE_SIZE = 20;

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
 *
 * 코스가 수백 개로 늘어나도 화면이 무거워지지 않도록 카드는 PAGE_SIZE(20)개씩만 그리고 [더 보기]로 늘립니다.
 * 필터를 바꾸면 다시 첫 20개부터 보여줍니다. 사람이 직접 검수한 코스(CURATED)가 항상 앞에 오고,
 * 같은 등급 안에서는 원래 순서를 유지합니다.
 */
export default function WalkExplorer({ walks, lang, preview = false }: WalkExplorerProps) {
  const t = getDictionary(lang);
  const [format, setFormat] = useState<CourseFormat | null>(null);
  const [region, setRegion] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);

  const regionChips = useMemo(() => collectRegionChips(walks, lang), [walks, lang]);

  const filtered = useMemo(() => {
    const matched = walks.filter((walk) => {
      if (format !== null && walk.course_format !== format) return false;
      if (region !== null && getRegionChip(walk, lang).key !== region) return false;
      return true;
    });
    // 검수한 코스를 먼저, 공공데이터 기반 코스는 뒤로 (Array.prototype.sort 는 안정 정렬이라 같은 등급은 원래 순서 유지)
    const rank = (walk: WalkListItem): number => (walk.data_tier === 'CURATED' ? 0 : 1);
    return [...matched].sort((a, b) => rank(a) - rank(b));
  }, [walks, format, region, lang]);

  const visible = useMemo(() => filtered.slice(0, limit), [filtered, limit]);
  const curatedVisible = visible.filter((walk) => walk.data_tier === 'CURATED');
  const publicVisible = visible.filter((walk) => walk.data_tier !== 'CURATED');
  const remaining = filtered.length - visible.length;
  const noFilter = format === null && region === null;

  function reset() {
    setFormat(null);
    setRegion(null);
    setLimit(PAGE_SIZE);
  }

  function toggleFormat(value: CourseFormat) {
    setFormat((current) => (current === value ? null : value));
    setLimit(PAGE_SIZE);
  }

  function toggleRegion(key: string) {
    setRegion((current) => (current === key ? null : key));
    setLimit(PAGE_SIZE);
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
            <Chip key={value} active={format === value} onClick={() => toggleFormat(value)}>
              {courseFormatLabel(t, value)}
            </Chip>
          ))}
          <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-slate-300" />
          {regionChips.map((chip) => (
            <Chip key={chip.key} active={region === chip.key} onClick={() => toggleRegion(chip.key)}>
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
        <>
          {[curatedVisible, publicVisible].map((group, i) =>
            group.length === 0 ? null : (
              <div key={i} className={i === 1 && curatedVisible.length > 0 ? 'mt-10' : ''}>
                {i === 1 ? (
                  <div className="mb-3">
                    <h3 className="text-lg font-black tracking-tight">{t.publicDataTitle}</h3>
                    <p className="mt-1 text-xs text-slate-500">{t.publicDataSub}</p>
                  </div>
                ) : null}
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {group.map((walk) => (
                    <li key={walk.id}>
                      <WalkCard walk={walk} lang={lang} preview={preview} />
                    </li>
                  ))}
                </ul>
              </div>
            ),
          )}

          {remaining > 0 ? (
            <div className="mt-6 flex flex-col items-center gap-2">
              <p role="status" aria-live="polite" className="text-xs font-semibold text-slate-500">
                {t.loadMoreStatus
                  .replace('{shown}', String(visible.length))
                  .replace('{total}', String(filtered.length))}
              </p>
              <button
                type="button"
                onClick={() => setLimit((current) => current + PAGE_SIZE)}
                className="min-h-11 rounded-full border border-slate-300 bg-white px-6 text-sm font-bold text-slate-800 hover:border-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                {t.loadMore}
              </button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
