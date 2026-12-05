import AdminDashboard from '@/components/admin/AdminDashboard';
import AdminLogin from '@/components/admin/AdminLogin';
import AdminSetupGuide from '@/components/admin/AdminSetupGuide';
import { ADMIN_COOKIE, isValidSessionToken } from '@/lib/admin-auth';
import { getAdminConfigStatus } from '@/lib/admin-config';
import { cookies } from 'next/headers';

// 쿠키를 읽으므로 항상 요청 시점에 렌더링합니다.
export const dynamic = 'force-dynamic';

/**
 * /admin — 환경변수 미설정이면 설정 안내, 로그인 전이면 비밀번호 폼, 로그인 후에는 대시보드를 보여줍니다.
 * (제보·요청 데이터는 로그인 후 클라이언트가 /api/admin/* 에서 가져옵니다)
 */
export default async function AdminPage() {
  const status = getAdminConfigStatus();
  if (!status.ready) return <AdminSetupGuide status={status} />;

  const cookieStore = await cookies();
  const loggedIn = isValidSessionToken(cookieStore.get(ADMIN_COOKIE)?.value);
  return loggedIn ? <AdminDashboard /> : <AdminLogin />;
}
