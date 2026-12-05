'use client';

import { useState, type FormEvent } from 'react';
import { getDictionary, type Locale } from '@/lib/i18n';
import { WalkRequestInputSchema } from '@/lib/schema';
import { getSupabaseClient } from '@/lib/supabase';
import Modal from './Modal';

interface RequestWalkModalProps {
  lang: Locale;
  /** 검색어를 작품명 입력칸의 초기값으로 채웁니다 */
  initialWorkTitle?: string;
  onClose: () => void;
  /** 접수 처리 후 토스트로 보여줄 메시지를 전달합니다 */
  onDone: (message: string) => void;
}

/** 검색 결과가 없을 때 여는 "코스 제작 요청" 모달 */
export default function RequestWalkModal({ lang, initialWorkTitle = '', onClose, onDone }: RequestWalkModalProps) {
  const t = getDictionary(lang);
  const [workTitle, setWorkTitle] = useState(initialWorkTitle);
  const [region, setRegion] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = WalkRequestInputSchema.safeParse({ work_title: workTitle, region, note, lang });
    if (!parsed.success) {
      setError(t.requestWorkRequired);
      return;
    }

    const payload = parsed.data;
    const client = getSupabaseClient();

    // Supabase 미연결(.env.local 없음): 로컬 테스트용 토스트로만 폴백합니다.
    if (!client) {
      console.info('[WalkHere] 로컬 테스트: Supabase 미연결 — 코스 제작 요청은 서버에 저장되지 않았습니다.', payload);
      onDone(t.requestSuccessLocal);
      return;
    }

    setSubmitting(true);
    try {
      // 주의: walk_requests 에는 select 정책이 없으므로 .select() 를 체이닝하면 안 됩니다.
      const { error: insertError } = await client.from('walk_requests').insert({
        work_title: payload.work_title,
        region: payload.region === '' ? null : payload.region,
        note: payload.note === '' ? null : payload.note,
        lang: payload.lang,
      });
      if (insertError) throw insertError;
      onDone(t.requestSuccess);
    } catch (insertFailure) {
      console.error('[WalkHere] walk_requests insert failed', insertFailure);
      setError(t.requestError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={t.requestTitle} closeLabel={t.close} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">{t.requestWork}</span>
          <input
            type="text"
            value={workTitle}
            onChange={(event) => setWorkTitle(event.target.value)}
            maxLength={100}
            placeholder={t.requestWorkPlaceholder}
            className="w-full rounded-xl border border-slate-300 px-3 py-3 text-base focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-semibold">{t.requestRegion}</span>
          <input
            type="text"
            value={region}
            onChange={(event) => setRegion(event.target.value)}
            maxLength={100}
            placeholder={t.requestRegionPlaceholder}
            className="w-full rounded-xl border border-slate-300 px-3 py-3 text-base focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-semibold">{t.requestNote}</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={500}
            rows={3}
            placeholder={t.requestNotePlaceholder}
            className="w-full rounded-xl border border-slate-300 px-3 py-3 text-base focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </label>

        {error ? (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-2xl bg-slate-900 px-4 py-3.5 text-sm font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {submitting ? t.requestSending : t.requestSubmit}
        </button>
      </form>
    </Modal>
  );
}
