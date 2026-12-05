import type { AdminConfigStatus } from '@/lib/admin-config';
import { MIN_ADMIN_PASSWORD_LENGTH } from '@/lib/admin-config';

/** 어드민 환경변수가 비어 있을 때 에러 대신 보여주는 설정 안내 (값은 표시하지 않고 설정 여부만 보여줍니다) */
export default function AdminSetupGuide({ status }: { status: AdminConfigStatus }) {
  const rows: Array<{ name: string; ok: boolean; hint: string }> = [
    {
      name: 'ADMIN_PASSWORD',
      ok: status.adminPassword,
      hint: `어드민 로그인 비밀번호. ${MIN_ADMIN_PASSWORD_LENGTH}자 이상의 길고 무작위인 값을 쓰세요.`,
    },
    {
      name: 'NEXT_PUBLIC_SUPABASE_URL',
      ok: status.supabaseUrl,
      hint: 'Supabase > Project Settings > API 의 Project URL',
    },
    {
      name: 'SUPABASE_SERVICE_ROLE_KEY',
      ok: status.serviceRoleKey,
      hint: 'Supabase > Project Settings > API 의 service_role 키. 서버 전용 비밀 키입니다.',
    },
  ];

  return (
    <main className="mx-auto max-w-xl px-5 py-12">
      <h1 className="text-2xl font-extrabold tracking-tight">어드민 환경변수 설정이 필요해요</h1>
      <p className="mt-2 text-sm text-slate-600">
        아래 값이 모두 설정되어야 /admin 을 쓸 수 있어요. 로컬에서는 프로젝트 루트의 <code>.env.local</code> 에 추가하고
        개발 서버를 다시 시작하세요. 배포 환경(Vercel 등)에서는 프로젝트 환경변수에 추가한 뒤 다시 배포하세요.
      </p>

      <ul className="mt-6 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        {rows.map((row) => (
          <li key={row.name} className="flex items-start gap-3 p-4">
            <span
              className={`mt-0.5 inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-bold ${
                row.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
              }`}
            >
              {row.ok ? '설정됨' : '비어 있음'}
            </span>
            <div className="min-w-0">
              <p className="font-mono text-sm font-bold">{row.name}</p>
              <p className="mt-0.5 text-xs text-slate-600">{row.hint}</p>
            </div>
          </li>
        ))}
      </ul>

      <pre className="mt-6 overflow-x-auto rounded-2xl bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">
        {`# .env.local
ADMIN_PASSWORD=열두글자_이상의_긴_무작위_비밀번호
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=서버_전용_비밀_키`}
      </pre>

      <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">
        SUPABASE_SERVICE_ROLE_KEY 에는 절대 NEXT_PUBLIC_ 접두사를 붙이지 마세요. 브라우저에 노출되면 DB 전체가 열립니다.
        Supabase 를 쓰지 않는 로컬 개발에서는 이 안내가 정상이며, 어드민 없이도 앱의 다른 화면은 모두 동작합니다.
      </p>
    </main>
  );
}
