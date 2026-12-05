'use client';

import { ArrowUpRight, Home, Plane } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { track } from '@/lib/analytics';
import { field, getDictionary, isLocale, LOCALE_LABELS, locales, type Locale } from '@/lib/i18n';
import type { WalkListItem } from '@/lib/walk-list';
import ThemeCover from './ThemeCover';

const PROFILE_KEY = 'walkhere:profile';
const MAX_CARDS = 8;

/** 브라우저에만 저장하는 온보딩 응답. 서버로 보내지 않습니다. */
interface Profile {
  lang?: Locale;
  visitor?: boolean;
  done?: boolean;
}

function readProfile(): Profile {
  try {
    const raw = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? '{}') as Profile;
    return { ...raw, lang: raw.lang && isLocale(raw.lang) ? raw.lang : undefined };
  } catch {
    return {};
  }
}

function saveProfile(patch: Profile): Profile {
  const next = { ...readProfile(), ...patch };
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
  } catch {
    // 저장소가 막힌 브라우저에서는 매번 보여도 괜찮습니다.
  }
  return next;
}

/** 브라우저 언어로 가장 가까운 지원 언어를 추정 (선택을 대신하지 않고 강조만 합니다) */
function detectLocale(): Locale {
  const code = (navigator.language || 'en').toLowerCase();
  if (code.startsWith('ko')) return 'ko';
  if (code.startsWith('ja')) return 'ja';
  if (code.startsWith('zh')) return 'zh-tw';
  return 'en';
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

type Step = 'lang' | 'who' | 'work';

function stepOf(profile: Profile): Step {
  if (!profile.lang) return 'lang';
  if (profile.visitor === undefined) return 'who';
  return 'work';
}

interface FlowProps {
  walks: WalkListItem[];
  /** 현재 URL 의 언어 */
  lang: Locale;
  onSkip: () => void;
  /** 언어를 고르면 그 언어의 URL 로 옮겨 갑니다 */
  onLangChange: (next: Locale) => void;
}

function Flow({ walks, lang, onSkip, onLangChange }: FlowProps) {
  const [step, setStep] = useState<Step>('lang');
  const [detected, setDetected] = useState<Locale>(lang);
  const t = getDictionary(lang);

  useEffect(() => {
    setDetected(detectLocale());
    // 언어 이동 뒤에 다시 마운트되면 이어서 진행합니다.
    setStep(stepOf(readProfile()));
  }, []);

  const stepIndex = step === 'lang' ? 0 : step === 'who' ? 1 : 2;

  return (
    <div className="mx-auto flex min-h-full w-full max-w-xl flex-col px-5 pb-8 pt-8">
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i <= stepIndex ? 'bg-teal-600' : 'bg-slate-200'}`} />
        ))}
      </div>

      {step === 'lang' ? (
        <>
          <h1 className="mt-8 text-3xl font-black leading-tight tracking-tight">
            Language · 언어 · 言語 · 語言
          </h1>
          <ul className="mt-6 grid gap-3">
            {[detected, ...locales.filter((l) => l !== detected)].map((l) => (
              <li key={l}>
                <button
                  type="button"
                  onClick={() => {
                    saveProfile({ lang: l });
                    track('onboarding_language', { lang: l, detected: l === detected });
                    if (l === lang) setStep('who');
                    else onLangChange(l);
                  }}
                  className={`flex min-h-16 w-full items-center justify-between rounded-2xl border px-5 text-lg font-bold active:bg-slate-100 ${
                    l === detected ? 'border-teal-600 bg-teal-50 text-teal-900' : 'border-slate-200 bg-white text-slate-900'
                  }`}
                >
                  {LOCALE_LABELS[l]}
                  <ArrowUpRight size={18} aria-hidden="true" className="text-slate-400" />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {step === 'who' ? (
        <>
          <h1 className="mt-8 text-3xl font-black leading-tight tracking-tight">{t.onboardWhoTitle}</h1>
          <ul className="mt-6 grid gap-3">
            {[
              { visitor: false, Icon: Home, label: t.onboardResident },
              { visitor: true, Icon: Plane, label: t.onboardVisitor },
            ].map(({ visitor, Icon, label }) => (
              <li key={String(visitor)}>
                <button
                  type="button"
                  onClick={() => {
                    saveProfile({ visitor });
                    track('onboarding_user_type', { lang, visitor });
                    setStep('work');
                  }}
                  className="flex min-h-24 w-full items-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 text-left text-lg font-bold active:bg-slate-100"
                >
                  <Icon size={26} aria-hidden="true" className="shrink-0 text-teal-700" />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {step === 'work' ? (
        <>
          <h1 className="mt-8 text-3xl font-black leading-tight tracking-tight">{t.onboardTitle}</h1>
          <p className="mt-2 text-sm text-slate-600">{t.onboardSub}</p>
          <ul className="mt-6 grid grid-cols-2 gap-3">
            {pickCards(walks).map((walk) => (
              <li key={walk.id}>
                <Link
                  href={`/${lang}/walks/${walk.slug}`}
                  onClick={() => {
                    saveProfile({ done: true });
                    track('onboarding_work_picked', { lang, slug: walk.slug, visitor: readProfile().visitor ?? false });
                  }}
                  className="group block overflow-hidden rounded-3xl shadow-sm active:scale-[0.98]"
                >
                  <ThemeCover
                    themeColor={walk.work.theme_color}
                    seed={walk.slug}
                    pins={walk.pins}
                    photo={walk.photo}
                    mediaType={walk.work.media_type}
                    className="aspect-[4/5] text-white"
                  >
                    <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent" />
                    <span className="absolute left-3 top-3 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm">
                      {walk.work.media_type === 'movie' ? t.mediaMovie : t.mediaDrama}
                      {walk.work.release_year ? ` · ${walk.work.release_year}` : ''}
                    </span>
                    <span className="absolute right-3 top-3 flex size-7 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </span>
                    <span className="absolute inset-x-3 bottom-3">
                      <span className="block text-xl font-black leading-tight">{field(lang, walk.work, 'title')}</span>
                      <span className="mt-1 block truncate text-xs text-white/80">{field(lang, walk, 'region')}</span>
                    </span>
                  </ThemeCover>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <button
        type="button"
        onClick={() => {
          track('onboarding_skipped', { lang, step });
          onSkip();
        }}
        className="mx-auto mt-6 min-h-11 px-4 text-sm font-semibold text-slate-500 underline underline-offset-4 active:text-slate-800"
      >
        {t.onboardSkip}
      </button>
    </div>
  );
}

/** /[lang]/welcome 페이지용 */
export function OnboardingPage({ walks, lang }: { walks: WalkListItem[]; lang: Locale }) {
  const router = useRouter();
  return (
    <Flow
      walks={walks}
      lang={lang}
      onSkip={() => {
        saveProfile({ done: true });
        router.push(`/${lang}`);
      }}
      onLangChange={(next) => router.replace(`/${next}/welcome`)}
    />
  );
}

/** 홈 위에 첫 방문 때 한 번만 덮는 전체 화면. 가린 아래 홈은 그대로 렌더링돼 검색 엔진에는 영향이 없습니다. */
export function OnboardingGate({ walks, lang }: { walks: WalkListItem[]; lang: Locale }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const t = getDictionary(lang);

  useEffect(() => {
    if (!readProfile().done) setOpen(true);
  }, []);

  const close = () => {
    saveProfile({ done: true });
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
      <Flow walks={walks} lang={lang} onSkip={close} onLangChange={(next) => router.replace(`/${next}`)} />
    </div>,
    document.body,
  );
}
