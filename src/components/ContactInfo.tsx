import { getDictionary, type Locale } from '@/lib/i18n';
import { CONTACT_EMAIL, OPERATOR_NAME, PRIVACY_EFFECTIVE_DATE } from '@/lib/site';

interface ContactInfoProps {
  lang: Locale;
  /** 개인정보 처리방침에서는 운영자·시행일도 함께 보여줍니다 */
  showOperator?: boolean;
}

/** 문의 이메일(NEXT_PUBLIC_CONTACT_EMAIL) / 운영자 / 시행일. 값이 없으면 "미설정" 안내로 폴백합니다. */
export default function ContactInfo({ lang, showOperator = false }: ContactInfoProps) {
  const t = getDictionary(lang);

  return (
    <section aria-labelledby="legal-contact" className="mt-8 rounded-2xl bg-slate-100 p-5">
      <h2 id="legal-contact" className="text-lg font-extrabold tracking-tight">
        {t.legalContact}
      </h2>
      {CONTACT_EMAIL ? (
        <p className="mt-2 text-sm">
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="font-semibold text-brand-700 underline underline-offset-2 hover:text-brand-800"
          >
            {CONTACT_EMAIL}
          </a>
        </p>
      ) : (
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{t.legalContactMissing}</p>
      )}

      {showOperator ? (
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-bold text-slate-500">{t.legalOperator}</dt>
            <dd className="mt-0.5 font-semibold text-slate-800">{OPERATOR_NAME || t.legalOperatorMissing}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold text-slate-500">{t.legalEffective}</dt>
            <dd className="mt-0.5 font-semibold text-slate-800">
              {PRIVACY_EFFECTIVE_DATE || t.legalEffectiveMissing}
            </dd>
          </div>
        </dl>
      ) : null}
    </section>
  );
}
