'use client';

import Fuse from 'fuse.js';
import { Search, SearchX, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { getDictionary, type Locale } from '@/lib/i18n';
import type { WalkListItem } from '@/lib/walk-list';
import RequestWalkModal from './RequestWalkModal';
import Toast from './Toast';
import WalkCard from './WalkCard';

interface SearchViewProps {
  walks: WalkListItem[];
  lang: Locale;
  preview?: boolean;
}

/** 처음 보여주는 카드 수, 그리고 [더 보기]를 누를 때마다 늘어나는 카드 수 (코스가 수백 개여도 HTML·DOM 이 커지지 않게) */
const PAGE_SIZE = 20;

/** Fuse 가 검색하는 한 코스 분량의 평탄화 문서 (한/영 작품명·코스명·지역·스팟명) */
interface SearchDoc {
  walkId: string;
  workTitles: string[];
  walkTitles: string[];
  regions: string[];
  spotNames: string[];
}

function nonEmpty(values: Array<string | null>): string[] {
  return values.filter((v): v is string => v !== null && v.trim() !== '');
}

function toDoc(walk: WalkListItem): SearchDoc {
  return {
    walkId: walk.id,
    // 모든 언어의 이름을 함께 색인해 어느 언어로 검색해도 찾을 수 있게 합니다 (빈 번역은 제외).
    workTitles: nonEmpty([walk.work.title_ko, walk.work.title_en, walk.work.title_ja, walk.work.title_zh_tw]),
    walkTitles: nonEmpty([walk.title_ko, walk.title_en, walk.title_ja, walk.title_zh_tw]),
    regions: nonEmpty([walk.region_ko, walk.region_en, walk.region_ja, walk.region_zh_tw, walk.region_key]),
    spotNames: walk.spots.flatMap((spot) =>
      nonEmpty([spot.name_ko ?? null, spot.name_en ?? null, spot.name_ja ?? null, spot.name_zh_tw ?? null]),
    ),
  };
}

/** 한/영 오타 허용 즉시 검색 + 결과 없음 상태(코스 제작 요청) */
export default function SearchView({ walks, lang, preview = false }: SearchViewProps) {
  const t = getDictionary(lang);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [requestOpen, setRequestOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const fuse = useMemo(
    () =>
      new Fuse(walks.map(toDoc), {
        keys: [
          { name: 'workTitles', weight: 0.35 },
          { name: 'walkTitles', weight: 0.3 },
          { name: 'regions', weight: 0.2 },
          { name: 'spotNames', weight: 0.15 },
        ],
        threshold: 0.35,
        ignoreLocation: true,
        minMatchCharLength: 1,
      }),
    [walks],
  );

  const trimmed = query.trim();
  const results = useMemo(() => {
    if (trimmed === '') return walks;
    const byId = new Map(walks.map((walk) => [walk.id, walk]));
    return fuse
      .search(trimmed)
      .map((hit) => byId.get(hit.item.walkId))
      .filter((walk): walk is WalkListItem => walk !== undefined);
  }, [fuse, trimmed, walks]);

  const visible = useMemo(() => results.slice(0, limit), [results, limit]);

  const closeRequest = useCallback(() => setRequestOpen(false), []);
  const dismissToast = useCallback(() => setToast(null), []);
  const handleRequestDone = useCallback((message: string) => {
    setRequestOpen(false);
    setToast(message);
  }, []);

  return (
    <>
      <div className="sticky top-14 z-30 -mx-4 bg-slate-50/90 px-4 py-2 backdrop-blur">
        <div className="relative">
          <Search
            size={20}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setLimit(PAGE_SIZE);
            }}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="h-12 w-full rounded-full border border-slate-200 bg-white pl-12 pr-12 text-base shadow-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
          {query !== '' ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setLimit(PAGE_SIZE);
              }}
              aria-label={t.searchClear}
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <X size={18} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="mb-3 mt-4 flex items-baseline justify-between">
        <h2 className="text-xl font-black tracking-tight">
          {trimmed === '' ? t.searchAllTitle : t.searchResultsTitle}
        </h2>
        <p role="status" className="text-sm font-semibold text-slate-500">
          {results.length} {t.courseCount}
        </p>
      </div>

      {results.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <SearchX size={36} strokeWidth={1.5} aria-hidden="true" className="mx-auto text-slate-400" />
          <h3 className="mt-4 text-lg font-bold">{t.searchEmptyTitle}</h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-600">{t.searchEmptyBody}</p>
          <button
            type="button"
            onClick={() => setRequestOpen(true)}
            className="mt-6 rounded-full bg-slate-900 px-6 py-3 text-sm font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            {t.searchEmptyCta}
          </button>
        </div>
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((walk) => (
              <li key={walk.id}>
                <WalkCard walk={walk} lang={lang} preview={preview} />
              </li>
            ))}
          </ul>

          {results.length > visible.length ? (
            <div className="mt-6 flex flex-col items-center gap-2">
              <p role="status" aria-live="polite" className="text-xs font-semibold text-slate-500">
                {t.loadMoreStatus
                  .replace('{shown}', String(visible.length))
                  .replace('{total}', String(results.length))}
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

      {requestOpen ? (
        <RequestWalkModal lang={lang} initialWorkTitle={trimmed} onClose={closeRequest} onDone={handleRequestDone} />
      ) : null}
      {toast ? <Toast message={toast} onDismiss={dismissToast} /> : null}
    </>
  );
}
