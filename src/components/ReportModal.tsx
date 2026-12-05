'use client';

import { useState, type FormEvent } from 'react';
import Modal from './Modal';
import type { Dict } from '@/lib/i18n';
import { REPORT_TYPES, ReportInputSchema, type ReportType } from '@/lib/schema';
import { getSupabaseClient } from '@/lib/supabase';

export type ReportResult = 'success' | 'local' | 'error';

interface ReportModalProps {
  t: Dict;
  spotId: string;
  spotName: string;
  onClose: () => void;
  onDone: (result: ReportResult) => void;
}

function reportTypeLabel(t: Dict, type: ReportType): string {
  const labels: Record<ReportType, string> = {
    preserved: t.reportTypePreserved,
    changed_business: t.reportTypeChangedBusiness,
    exterior_only: t.reportTypeExteriorOnly,
    set_removed: t.reportTypeSetRemoved,
    wrong_location: t.reportTypeWrongLocation,
    other: t.reportTypeOther,
  };
  return labels[type];
}

/** 현장 상태 제보. Supabase 가 없으면 콘솔 로그 + 토스트로 로컬 테스트를 완료 처리합니다. */
export default function ReportModal({ t, spotId, spotName, onClose, onDone }: ReportModalProps) {
  const [reportType, setReportType] = useState<ReportType>('changed_business');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);

    const parsed = ReportInputSchema.safeParse({
      spot_id: spotId,
      report_type: reportType,
      message: message.trim(),
    });
    if (!parsed.success) {
      setValidationError(t.reportMessageRequired);
      return;
    }

    const payload = parsed.data;
    const client = getSupabaseClient();

    if (!client) {
      console.info('[WalkHere] 로컬 테스트: Supabase 미연결 — 아래 제보는 서버에 저장되지 않았습니다.', payload);
      onDone('local');
      return;
    }

    setSubmitting(true);
    try {
      // 주의: spot_reports 에는 select 정책이 없으므로 .select() 를 체이닝하면 안 됩니다.
      const { error } = await client.from('spot_reports').insert({
        spot_id: payload.spot_id,
        report_type: payload.report_type,
        message: payload.message === '' ? null : payload.message,
      });
      if (error) throw error;
      onDone('success');
    } catch (error) {
      console.error('[WalkHere] spot_reports insert failed', error);
      onDone('error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={t.reportTitle} closeLabel={t.close} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-slate-600">
          <span className="font-semibold">{t.reportSpot}:</span> {spotName}
        </p>

        <label className="block">
          <span className="mb-1 block text-sm font-semibold">{t.reportType}</span>
          <select
            value={reportType}
            onChange={(event) => setReportType(event.target.value as ReportType)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
          >
            {REPORT_TYPES.map((type) => (
              <option key={type} value={type}>
                {reportTypeLabel(t, type)}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-semibold">{t.reportMessage}</span>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={1000}
            rows={4}
            placeholder={t.reportMessagePlaceholder}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
          />
        </label>

        {validationError ? (
          <p role="alert" className="text-sm text-red-600">
            {validationError}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-brand-700 px-4 py-3 text-sm font-bold text-white hover:bg-brand-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 disabled:opacity-60"
        >
          {submitting ? t.reportSending : t.reportSubmit}
        </button>
      </form>
    </Modal>
  );
}
