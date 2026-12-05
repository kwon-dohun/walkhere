'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { field, getDictionary, type Locale } from '@/lib/i18n';
import type { WalkListItem } from '@/lib/walk-list';
import ThemeCover from './ThemeCover';

const DONE_KEY = 'walkhere:onboarded';
const MAX_CARDS = 8;

function markDone() {
  try {
    localStorage.setItem(DONE_KEY, '1');
  } catch {
    // 저장소가 막힌 브라우저(사생활 보호 모드 등)에서는 매번 보여도 괜찮습니다.
  }
}

/** 작품마다 코스 하나만, 최대 8개 */
function pickCards(walks: WalkListItem[]): WalkListItem[] {
  const seen = new Set<string>();
  const out: WalkListItem[] = [];
  for (const walk of walks) {
    if (seen.has(walk.work.title_ko)) continue;
    seen.add(walk.work.title_ko);
    out.push(walk);
    if (out.length === MAX_CARDS) break;
  }
  return out;
}

interface PickerProps {
  walks: WalkListItem[];
  lang: Locale;
  onSkip: () => void;
}

function Picker({ walks, lang, onSkip }: PickerProps) {
  const t = getDictionary(lang);
  const cards = pickCards(walks);

  return (
    <div className="mx-auto flex min-h-full w-full max-w-xl flex-col px-5 pb-8 pt-10">
      <p className="text-sm font-bold text-teal-700">{t.onboardLabel}</p>
      <h1 className="mt-2 text-3xl font-black leading-tight tracking-tight">{t.onboardTitle}</h1>
      <p className="mt-2 text-sm text-slate-600">{t.onboardSub}</p>

      <ul className="mt-6 grid grid-cols-2 gap-3">
        {cards.map((walk) => (
          <li key={walk.id}>
            <Link
              href={`/${lang}/walks/${walk.slug}`}
              onClick={markDone}
              className="block overflow-hidden rounded-2xl active:scale-[0.98] active:opacity-90"
            >
              <ThemeCover
                themeColor={walk.work.theme_color}
                seed={walk.slug}
                mediaType={walk.work.media_type}
                className="flex aspect-[4/5] flex-col justify-end p-3 text-white"
              >
                <span className="text-lg font-black leading-tight">{field(lang, walk.work, 'title')}</span>
                <span className="mt-1 text-xs text-white/80">
                  {field(lang, walk, 'region')}
                  {walk.work.release_year ? ` · ${walk.work.release_year}` : ''}
                </span>
              </ThemeCover>
            </Link>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={onSkip}
        className="mx-auto mt-6 min-h-11 px-4 text-sm font-semibold text-slate-500 underline underline-offset-4 active:text-slate-800"
      >
        {t.onboardSkip}
      </button>
    </div>
  );
}

/** /[lang]/welcome 페이지용: 건너뛰면 홈으로 */
export function OnboardingPage({ walks, lang }: { walks: WalkListItem[]; lang: Locale }) {
  const router = useRouter();
  return (
    <Picker
      walks={walks}
      lang={lang}
      onSkip={() => {
        markDone();
        router.push(`/${lang}`);
      }}
    />
  );
}

/** 홈 위에 첫 방문 때 한 번만 덮는 전체 화면. 가린 아래 홈은 그대로 렌더링돼 검색 엔진에는 영향이 없습니다. */
export function OnboardingGate({ walks, lang }: { walks: WalkListItem[]; lang: Locale }) {
  const [open, setOpen] = useState(false);
  const t = getDictionary(lang);

  useEffect(() => {
    try {
      if (!localStorage.getItem(DONE_KEY)) setOpen(true);
    } catch {
      setOpen(true);
    }
  }, []);

  const close = () => {
    markDone();
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!open || walks.length === 0) return null;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t.onboardLabel} className="fixed inset-0 z-[100] overflow-y-auto bg-white">
      <Picker walks={walks} lang={lang} onSkip={close} />
    </div>,
    document.body,
  );
}
