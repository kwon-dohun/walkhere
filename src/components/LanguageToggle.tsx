'use client';

import { Check, ChevronDown, Globe } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { LOCALE_LABELS, locales, type Locale } from '@/lib/i18n';
import { withPreview } from '@/lib/preview';
import { usePreview } from '@/lib/use-preview';

interface LanguageToggleProps {
  lang: Locale;
  label: string;
}

/** 현재 경로를 유지한 채 4개 언어(한국어/English/日本語/繁體中文)로 전환하는 드롭다운 (미리보기 모드도 유지) */
export default function LanguageToggle({ lang, label }: LanguageToggleProps) {
  const pathname = usePathname() ?? `/${lang}`;
  const rest = pathname.replace(/^\/(ko|en|ja|zh-tw)(?=\/|$)/, '');
  const preview = usePreview();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${label}: ${LOCALE_LABELS[lang]}`}
        className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
      >
        <Globe className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{LOCALE_LABELS[lang]}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open ? (
        <nav
          id={menuId}
          aria-label={label}
          className="absolute right-0 z-50 mt-2 min-w-[9rem] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-sm shadow-lg"
        >
          <ul>
            {locales.map((l) => {
              const active = l === lang;
              return (
                <li key={l}>
                  <Link
                    href={withPreview(`/${l}${rest}`, preview)}
                    hrefLang={l === 'zh-tw' ? 'zh-TW' : l}
                    lang={l === 'zh-tw' ? 'zh-TW' : l}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between gap-3 px-3 py-2 hover:bg-slate-100 focus:bg-slate-100 focus:outline-none ${
                      active ? 'font-bold text-slate-900' : 'text-slate-600'
                    }`}
                  >
                    <span>{LOCALE_LABELS[l]}</span>
                    {active ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
