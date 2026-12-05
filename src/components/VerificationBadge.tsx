import { Shield, ShieldAlert, ShieldCheck } from 'lucide-react';
import { getDictionary, type Locale } from '@/lib/i18n';
import type { VerificationLevel } from '@/lib/walk-meta';

/** 코스의 장면 검수 상태 (검수 완료 / 일부 / 전) */
export default function VerificationBadge({ level, lang }: { level: VerificationLevel; lang: Locale }) {
  const t = getDictionary(lang);

  if (level === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 text-emerald-700">
        <ShieldCheck size={14} aria-hidden="true" />
        {t.verifyVerified}
      </span>
    );
  }
  if (level === 'partial') {
    return (
      <span className="inline-flex items-center gap-1 text-amber-700">
        <ShieldAlert size={14} aria-hidden="true" />
        {t.verifyPartial}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-slate-500">
      <Shield size={14} aria-hidden="true" />
      {t.verifyUnverified}
    </span>
  );
}
