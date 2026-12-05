/**
 * 초경량 어드민 인증 (서버 전용 — 'use client' 컴포넌트에서 import 하지 마세요).
 *
 * - 회원가입 없이 환경변수 ADMIN_PASSWORD 하나로 보호합니다.
 * - 로그인에 성공하면 HTTP-only 쿠키에 서명된 세션 토큰(만료시각.HMAC)을 넣습니다.
 *   토큰은 ADMIN_PASSWORD 로 서명하므로 비밀번호를 바꾸면 기존 세션이 모두 무효가 됩니다.
 * - 쿠키는 SameSite=Strict 이고, 상태를 바꾸는 요청(POST/PATCH)은 Origin 이 같은 사이트인지 한 번 더 검사합니다.
 * - 로그인 실패는 IP 별로 횟수를 제한합니다 (서버리스에서는 인스턴스별 메모리 기준이라 보조 수단입니다).
 *   그래서 ADMIN_PASSWORD 는 12자 이상의 길고 무작위인 값을 쓰도록 강제합니다.
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getAdminConfigStatus, MIN_ADMIN_PASSWORD_LENGTH, readAdminPassword } from './admin-config';

export const ADMIN_COOKIE = 'walkhere_admin';
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

const MAX_LOGIN_FAILURES = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function adminPassword(): string {
  return readAdminPassword();
}

export function isAdminPasswordConfigured(): boolean {
  return adminPassword().length >= MIN_ADMIN_PASSWORD_LENGTH;
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

/** 길이가 달라도 시간 차이로 새지 않도록 SHA-256 다이제스트끼리 비교합니다. */
export function verifyPassword(input: string): boolean {
  const expected = adminPassword();
  if (expected.length < MIN_ADMIN_PASSWORD_LENGTH) return false;
  return timingSafeEqual(sha256(input), sha256(expected));
}

function signature(expiresAt: number): string {
  return createHmac('sha256', `walkhere-admin-session-v1:${adminPassword()}`).update(String(expiresAt)).digest('hex');
}

export function createSessionToken(nowMs: number = Date.now()): string {
  const expiresAt = Math.floor(nowMs / 1000) + SESSION_TTL_SECONDS;
  return `${expiresAt}.${signature(expiresAt)}`;
}

export function isValidSessionToken(token: string | undefined | null, nowMs: number = Date.now()): boolean {
  if (!token || !isAdminPasswordConfigured()) return false;
  const [expiresRaw, sig] = token.split('.');
  const expiresAt = Number(expiresRaw);
  if (!sig || !Number.isInteger(expiresAt) || expiresAt * 1000 < nowMs) return false;
  const expected = Buffer.from(signature(expiresAt), 'hex');
  const actual = Buffer.from(sig, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function sessionCookieOptions(maxAge: number = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    sameSite: 'strict' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  };
}

/** 상태 변경 요청이 같은 사이트에서 왔는지 (CSRF 보조 방어). Origin 이 없으면 거부합니다. */
export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function jsonNoStore(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

/** 어드민 API 공통 가드. 통과하면 null, 아니면 그대로 반환할 응답을 돌려줍니다. */
export function requireAdmin(request: NextRequest): NextResponse | null {
  if (!getAdminConfigStatus().ready) return jsonNoStore({ error: 'not_configured' }, 503);

  const isRead = request.method === 'GET' || request.method === 'HEAD';
  if (!isRead && !isSameOrigin(request)) return jsonNoStore({ error: 'bad_origin' }, 403);

  if (!isValidSessionToken(request.cookies.get(ADMIN_COOKIE)?.value)) {
    return jsonNoStore({ error: 'unauthorized' }, 401);
  }
  return null;
}

/* ---- 로그인 실패 횟수 제한 (인스턴스 메모리) ---- */

const failures = new Map<string, { count: number; resetAt: number }>();

export function clientKey(request: NextRequest): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

export function isLoginBlocked(key: string, nowMs: number = Date.now()): boolean {
  const entry = failures.get(key);
  if (!entry) return false;
  if (entry.resetAt < nowMs) {
    failures.delete(key);
    return false;
  }
  return entry.count >= MAX_LOGIN_FAILURES;
}

export function recordLoginFailure(key: string, nowMs: number = Date.now()): void {
  const entry = failures.get(key);
  if (!entry || entry.resetAt < nowMs) {
    failures.set(key, { count: 1, resetAt: nowMs + LOGIN_WINDOW_MS });
    return;
  }
  entry.count += 1;
}

export function clearLoginFailures(key: string): void {
  failures.delete(key);
}
