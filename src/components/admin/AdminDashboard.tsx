'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  REQUEST_STATUSES,
  type AdminReport,
  type AdminRequest,
  type ReportAction,
  type RequestStatus,
} from '@/lib/admin-types';
import type { ReportType, SiteStatus } from '@/lib/schema';

/** 운영자 전용 화면이라 문구는 한국어로 고정합니다 (일반 사용자용 4개 국어 사전 대상이 아님). */

type Tab = 'reports' | 'requests';

const REPORT_TYPE_LABEL: Record<ReportType, string> = {
  preserved: '원형 유지',
  changed_business: '업종 변경',
  exterior_only: '외부 관람만 가능',
  set_removed: '세트 철거',
  wrong_location: '위치가 달라요',
  other: '기타',
};

const SITE_STATUS_LABEL: Record<SiteStatus, string> = {
  preserved: '원형 유지',
  changed_business: '업종 변경',
  exterior_only: '외부 관람만 가능',
  set_removed: '세트 철거',
};

const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  NEW: '새 요청',
  REVIEWED: '검토함',
  DONE: '처리 완료',
};

const REQUEST_STATUS_CLASS: Record<RequestStatus, string> = {
  NEW: 'bg-rose-100 text-rose-800',
  REVIEWED: 'bg-amber-100 text-amber-800',
  DONE: 'bg-emerald-100 text-emerald-800',
};

const REPORT_STATUS_LABEL: Record<string, string> = {
  pending: '대기',
  reviewed: '확인 완료(반영 없음)',
  applied: '스팟에 반영됨',
  dismissed: '기각',
};

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' }).format(date);
}

export default function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('reports');
  const [message, setMessage] = useState<string | null>(null);

  const [reports, setReports] = useState<AdminReport[] | null>(null);
  const [showResolved, setShowResolved] = useState(false);
  const [requests, setRequests] = useState<AdminRequest[] | null>(null);
  const [requestFilter, setRequestFilter] = useState<'ALL' | RequestStatus>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);

  /** 세션이 만료되면(401) 서버 컴포넌트를 다시 불러와 로그인 화면으로 돌려보냅니다. */
  const callApi = useCallback(
    async (path: string, init?: RequestInit): Promise<Response | null> => {
      try {
        const response = await fetch(path, {
          ...init,
          headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
        });
        if (response.status === 401) {
          router.refresh();
          return null;
        }
        return response;
      } catch {
        setMessage('서버에 연결하지 못했어요.');
        return null;
      }
    },
    [router],
  );

  const loadReports = useCallback(async () => {
    const response = await callApi(`/api/admin/reports?show=${showResolved ? 'all' : 'pending'}`);
    if (!response) return;
    if (!response.ok) {
      setMessage('제보 목록을 불러오지 못했어요.');
      return;
    }
    const body = (await response.json()) as { reports: AdminReport[] };
    setReports(body.reports);
  }, [callApi, showResolved]);

  const loadRequests = useCallback(async () => {
    const response = await callApi('/api/admin/requests');
    if (!response) return;
    if (!response.ok) {
      setMessage('코스 요청 목록을 불러오지 못했어요.');
      return;
    }
    const body = (await response.json()) as { requests: AdminRequest[] };
    setRequests(body.requests);
  }, [callApi]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  async function handleLogout() {
    await callApi('/api/admin/logout', { method: 'POST' });
    router.refresh();
  }

  async function handleReportAction(report: AdminReport, action: ReportAction) {
    if (busyId) return;
    setBusyId(report.id);
    setMessage(null);
    const response = await callApi(`/api/admin/reports/${report.id}`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
    setBusyId(null);
    if (!response) return;
    if (response.ok) {
      setMessage(
        action === 'apply'
          ? `'${report.spotName ?? '스팟'}' 상태를 반영하고 확인일을 오늘로 갱신했어요. (data/initial-walks.json 도 같은 값으로 맞춰 주세요)`
          : '처리 완료로 표시했어요.',
      );
      await loadReports();
      return;
    }
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    setMessage(
      body.error === 'already_resolved'
        ? '이미 처리된 제보예요.'
        : body.error === 'not_applicable'
          ? '이 제보 유형은 자동 반영할 수 없어요.'
          : '처리하지 못했어요. 잠시 뒤에 다시 시도해 주세요.',
    );
  }

  async function handleRequestUpdate(
    request: AdminRequest,
    patch: { status?: RequestStatus; admin_note?: string | null },
  ): Promise<boolean> {
    setMessage(null);
    const response = await callApi(`/api/admin/requests/${request.id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (!response) return false;
    if (!response.ok) {
      setMessage('저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.');
      return false;
    }
    setRequests((current) =>
      current
        ? current.map((item) =>
            item.id === request.id
              ? {
                  ...item,
                  status: patch.status ?? item.status,
                  adminNote:
                    patch.admin_note === undefined
                      ? item.adminNote
                      : patch.admin_note === null || patch.admin_note.trim() === ''
                        ? null
                        : patch.admin_note.trim(),
                }
              : item,
          )
        : current,
    );
    return true;
  }

  const visibleRequests = requests?.filter((item) => requestFilter === 'ALL' || item.status === requestFilter) ?? null;
  const newRequestCount = requests?.filter((item) => item.status === 'NEW').length ?? 0;
  const pendingReportCount = reports?.filter((item) => !item.resolved).length ?? 0;

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold tracking-tight">WalkHere Admin</h1>
        <button
          type="button"
          onClick={handleLogout}
          className="min-h-9 rounded-full border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
        >
          로그아웃
        </button>
      </header>

      <div role="tablist" aria-label="관리 항목" className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          role="tab"
          id="tab-reports"
          aria-selected={tab === 'reports'}
          aria-controls="panel-reports"
          onClick={() => setTab('reports')}
          className={`min-h-11 rounded-xl text-sm font-bold ${
            tab === 'reports' ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700'
          }`}
        >
          현장 제보 {reports && !showResolved ? `(${pendingReportCount})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          id="tab-requests"
          aria-selected={tab === 'requests'}
          aria-controls="panel-requests"
          onClick={() => setTab('requests')}
          className={`min-h-11 rounded-xl text-sm font-bold ${
            tab === 'requests' ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700'
          }`}
        >
          코스 요청 {requests ? `(새 요청 ${newRequestCount})` : ''}
        </button>
      </div>

      {message ? (
        <p role="status" className="mt-4 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white">
          {message}
        </p>
      ) : null}

      {tab === 'reports' ? (
        <section id="panel-reports" role="tabpanel" aria-labelledby="tab-reports" className="mt-4">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={showResolved}
              onChange={(event) => setShowResolved(event.target.checked)}
              className="h-4 w-4"
            />
            처리 완료된 제보도 보기
          </label>

          {reports === null ? (
            <p className="mt-4 text-sm text-slate-500">불러오는 중…</p>
          ) : reports.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              {showResolved ? '제보가 없어요.' : '처리할 제보가 없어요.'}
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {reports.map((report) => {
                const busy = busyId === report.id;
                return (
                  <li key={report.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-bold text-indigo-800">
                        {REPORT_TYPE_LABEL[report.reportType]}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                          report.resolved ? 'bg-slate-100 text-slate-600' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {REPORT_STATUS_LABEL[report.status] ?? report.status}
                      </span>
                      <span className="text-xs text-slate-500">{formatDateTime(report.createdAt)}</span>
                    </div>

                    <p className="mt-2 text-base font-extrabold">{report.spotName ?? '(삭제된 스팟)'}</p>
                    <p className="text-xs text-slate-500">
                      {report.walkTitle ?? '-'} {report.walkSlug ? `· ${report.walkSlug}` : ''}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      현재 상태: {report.currentSiteStatus ? SITE_STATUS_LABEL[report.currentSiteStatus] : '미확인'} · 마지막
                      확인일: {report.lastVerifiedAt ?? '없음'}
                    </p>

                    {report.message ? (
                      <p className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                        {report.message}
                      </p>
                    ) : null}

                    {!report.resolved ? (
                      <div className="mt-3 space-y-2">
                        {report.applicableStatus ? (
                          <p className="text-xs font-semibold text-slate-600">
                            승인하면 스팟 상태가 &apos;{SITE_STATUS_LABEL[report.applicableStatus]}&apos;(으)로 바뀌고 마지막 확인일이
                            오늘(한국 시간)로 기록돼요. 직접 확인했거나 믿을 만한 제보일 때만 승인하세요.
                          </p>
                        ) : (
                          <p className="text-xs font-semibold text-amber-700">
                            이 유형은 상태값으로 자동 반영할 수 없어요. 데이터를 직접 고친 뒤 &apos;확인 완료&apos;로 표시하세요.
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy || report.applicableStatus === null}
                            onClick={() => handleReportAction(report, 'apply')}
                            className="min-h-10 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white active:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                          >
                            승인 및 스팟 상태 반영
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleReportAction(report, 'review')}
                            className="min-h-10 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                          >
                            반영 없이 확인 완료
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleReportAction(report, 'dismiss')}
                            className="min-h-10 rounded-xl border border-rose-300 bg-white px-3.5 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                          >
                            기각
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : (
        <section id="panel-requests" role="tabpanel" aria-labelledby="tab-requests" className="mt-4">
          <div role="group" aria-label="처리 상태 필터" className="flex flex-wrap gap-1.5">
            {(['ALL', ...REQUEST_STATUSES] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={requestFilter === option}
                onClick={() => setRequestFilter(option)}
                className={`min-h-9 rounded-full px-3.5 text-xs font-bold ${
                  requestFilter === option
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {option === 'ALL' ? '전체' : REQUEST_STATUS_LABEL[option]}
              </button>
            ))}
          </div>

          {visibleRequests === null ? (
            <p className="mt-4 text-sm text-slate-500">불러오는 중…</p>
          ) : visibleRequests.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              요청이 없어요.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {visibleRequests.map((request) => (
                <RequestCard key={request.id} request={request} onUpdate={handleRequestUpdate} />
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}

interface RequestCardProps {
  request: AdminRequest;
  onUpdate: (request: AdminRequest, patch: { status?: RequestStatus; admin_note?: string | null }) => Promise<boolean>;
}

function RequestCard({ request, onUpdate }: RequestCardProps) {
  const [note, setNote] = useState(request.adminNote ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const noteChanged = note.trim() !== (request.adminNote ?? '');

  async function saveNote() {
    setSaving(true);
    setSaved(false);
    const ok = await onUpdate(request, { admin_note: note });
    setSaving(false);
    setSaved(ok);
  }

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${REQUEST_STATUS_CLASS[request.status]}`}>
          {REQUEST_STATUS_LABEL[request.status]}
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">{request.lang}</span>
        <span className="text-xs text-slate-500">{formatDateTime(request.createdAt)}</span>
      </div>

      <p className="mt-2 break-words text-base font-extrabold">{request.workTitle}</p>
      {request.region ? <p className="text-sm text-slate-600">지역: {request.region}</p> : null}
      {request.note ? (
        <p className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{request.note}</p>
      ) : null}

      <div className="mt-3 grid gap-3 sm:grid-cols-[10rem_1fr]">
        <div>
          <label htmlFor={`status-${request.id}`} className="text-xs font-bold text-slate-600">
            처리 상태
          </label>
          <select
            id={`status-${request.id}`}
            value={request.status}
            onChange={(event) => void onUpdate(request, { status: event.target.value as RequestStatus })}
            className="mt-1 min-h-10 w-full rounded-xl border border-slate-300 bg-white px-2 text-sm"
          >
            {REQUEST_STATUSES.map((status) => (
              <option key={status} value={status}>
                {REQUEST_STATUS_LABEL[status]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`note-${request.id}`} className="text-xs font-bold text-slate-600">
            메모 (운영자만 볼 수 있어요)
          </label>
          <textarea
            id={`note-${request.id}`}
            value={note}
            maxLength={1000}
            rows={2}
            onChange={(event) => {
              setNote(event.target.value);
              setSaved(false);
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2 text-sm"
          />
          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              disabled={saving || !noteChanged}
              onClick={saveNote}
              className="min-h-9 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {saving ? '저장 중…' : '메모 저장'}
            </button>
            {saved ? <span className="text-xs font-semibold text-emerald-700">저장했어요</span> : null}
          </div>
        </div>
      </div>
    </li>
  );
}
