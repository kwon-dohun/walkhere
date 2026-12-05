'use client';

import { Bookmark } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { getDictionary, type Locale } from '@/lib/i18n';
import { withPreview } from '@/lib/preview';
import { useSavedWalks } from '@/lib/saved-walks';
import type { WalkWithRelations } from '@/lib/schema';
import WalkCard from './WalkCard';

interface SavedViewProps {
  walks: WalkWithRelations[];
  lang: Locale;
  preview?: boolean;
}

/** 저장함: localStorage 값을 읽기 전(ready=false)에는 스켈레톤을 보여 하이드레이션 불일치와 깜빡임을 막습니다. */
export default function SavedView({ walks, lang, preview = false }: SavedViewProps) {
  const t = getDictionary(lang);
  const { savedIds, ready } = useSavedWalks();

  const savedWalks = useMemo(() => {
    const byId = new Map(walks.map((walk) => [walk.id, walk]));
    // 저장한 순서(최근 저장이 먼저)를 유지하고, 더 이상 존재하지 않는 코스는 건너뜁니다.
    return savedIds.map((id) => byId.get(id)).filter((walk): walk is WalkWithRelations => walk !== undefined);
  }, [savedIds, walks]);

  if (!ready) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
        {[0, 1].map((i) => (
          <div key={i} className="h-72 animate-pulse rounded-3xl bg-slate-200/70" />
        ))}
      </div>
    );
  }

  if (savedWalks.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <Bookmark size={36} strokeWidth={1.5} aria-hidden="true" className="mx-auto text-slate-400" />
        <h2 className="mt-4 text-lg font-bold">{t.savedEmptyTitle}</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-600">{t.savedEmptyBody}</p>
        <Link
          href={withPreview(`/${lang}`, preview)}
          className="mt-6 inline-flex rounded-full bg-slate-900 px-6 py-3 text-sm font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
        >
          {t.savedEmptyCta}
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mb-3 text-sm font-semibold text-slate-500">
        {savedWalks.length} {t.courseCount}
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {savedWalks.map((walk) => (
          <li key={walk.id}>
            <WalkCard walk={walk} lang={lang} preview={preview} />
          </li>
        ))}
      </ul>
    </>
  );
}
