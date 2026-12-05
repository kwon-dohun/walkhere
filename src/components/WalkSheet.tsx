'use client';

import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Drawer } from 'vaul';
import { field, getDictionary, type Locale } from '@/lib/i18n';
import { withPreview } from '@/lib/preview';
import { SHEET_HEADER_PX, SHEET_HEIGHT_DVH, SHEET_SNAP_POINTS } from '@/lib/sheet';
import type { WalkWithRelations } from '@/lib/schema';
import BookmarkButton from './BookmarkButton';

/** 매 렌더링마다 새 배열이 만들어지지 않도록 모듈 상수로 둡니다 (vaul 이 snapPoints 변경을 감지하기 때문) */
const SNAP_POINTS: number[] = [...SHEET_SNAP_POINTS];

interface WalkSheetProps {
  walk: WalkWithRelations;
  lang: Locale;
  preview: boolean;
  /** 현재 스냅 비율 (0.35 / 0.65 / 0.95) */
  snap: number;
  onSnapChange: (snap: number) => void;
  children: ReactNode;
}

/**
 * 모바일 코스 상세 바텀시트 (vaul).
 * - 지도는 뒤에서 그대로 조작할 수 있도록 modal={false}, 닫을 수 없는 시트(dismissible={false})입니다.
 * - 핸들/제목 줄을 끌어 35% / 65% / 95% 로 높이를 바꾸고, 본문은 어느 높이에서나 안쪽에서 스크롤됩니다.
 */
export default function WalkSheet({ walk, lang, preview, snap, onSnapChange, children }: WalkSheetProps) {
  const t = getDictionary(lang);
  const title = field(lang, walk, 'title');
  // 시트는 항상 SHEET_HEIGHT_DVH 높이이고 snap 비율만큼만 화면에 보입니다.
  // 보이는 만큼만 스크롤 영역으로 잡아야 아래쪽 카드가 화면 밖에 잘리지 않습니다.
  const scrollHeight = `calc(${(snap * SHEET_HEIGHT_DVH).toFixed(2)}dvh - ${SHEET_HEADER_PX}px)`;

  return (
    <Drawer.Root
      open
      modal={false}
      dismissible={false}
      noBodyStyles
      snapPoints={SNAP_POINTS}
      activeSnapPoint={snap}
      setActiveSnapPoint={(value) => {
        if (typeof value === 'number') onSnapChange(value);
      }}
    >
      <Drawer.Portal>
        <Drawer.Content
          onOpenAutoFocus={(event) => event.preventDefault()}
          className="fixed inset-x-0 bottom-0 z-30 flex flex-col rounded-t-3xl border border-b-0 border-slate-200 bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.14)] outline-none"
          style={{ height: `${SHEET_HEIGHT_DVH}dvh` }}
        >
          <Drawer.Title className="sr-only">{title}</Drawer.Title>
          <Drawer.Description className="sr-only">{t.sheetDragHint}</Drawer.Description>

          {/* 드래그 핸들 */}
          <div className="flex h-5 shrink-0 items-center justify-center" aria-hidden="true">
            <span className="h-1.5 w-10 rounded-full bg-slate-300" />
          </div>

          {/* 제목 줄: 뒤로 / 작품·코스명 / 코스 저장 */}
          <div className="flex h-16 shrink-0 items-center gap-2 px-3">
            <Link
              href={withPreview(`/${lang}`, preview)}
              aria-label={t.back}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-500">
                {field(lang, walk.work, 'title')}
              </p>
              <h1 className="truncate text-base font-extrabold leading-snug tracking-tight">{title}</h1>
            </div>
            <BookmarkButton walkId={walk.id} lang={lang} variant="plain" />
          </div>

          <div
            data-vaul-no-drag
            className="overflow-y-auto overscroll-contain border-t border-slate-100 px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-4"
            style={{ height: scrollHeight }}
          >
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
