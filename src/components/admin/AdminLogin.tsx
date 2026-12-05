'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

/** 비밀번호 로그인 폼. 성공하면 서버가 HTTP-only 세션 쿠키를 심고, 페이지를 새로고침해 대시보드로 넘어갑니다. */
export default function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (response.ok) {
        setPassword('');
        router.refresh();
        return;
      }
      if (response.status === 429) setError('시도 횟수가 너무 많아요. 15분 뒤에 다시 시도해 주세요.');
      else if (response.status === 401) setError('비밀번호가 맞지 않아요.');
      else setError('로그인하지 못했어요. 잠시 뒤에 다시 시도해 주세요.');
    } catch {
      setError('서버에 연결하지 못했어요.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5">
      <h1 className="text-2xl font-extrabold tracking-tight">WalkHere Admin</h1>
      <p className="mt-1 text-sm text-slate-600">운영자 비밀번호를 입력해 주세요.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-3">
        <label htmlFor="admin-password" className="block text-xs font-bold text-slate-600">
          비밀번호
        </label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
        />
        {error ? (
          <p role="alert" className="text-sm font-semibold text-rose-700">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy || password === ''}
          className="min-h-11 w-full rounded-xl bg-slate-900 px-4 text-sm font-bold text-white active:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {busy ? '확인 중…' : '로그인'}
        </button>
      </form>
    </main>
  );
}
