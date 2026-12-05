/** 사이트 공개 URL (sitemap / OpenGraph / hreflang 용). 끝의 슬래시는 제거합니다. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const SITE_NAME = 'WalkHere';

/* ------------------------------------------------------------------
 * 법적 안내 페이지(/about, /privacy)에 표시되는 운영 정보.
 * 배포 전에 이 값들을 채우세요. 비어 있으면 페이지에 "미설정" 안내가 대신 표시됩니다.
 * ------------------------------------------------------------------ */

/** 문의 이메일. .env.local 의 NEXT_PUBLIC_CONTACT_EMAIL 로 설정합니다 (빈 값이면 null) */
export const CONTACT_EMAIL: string | null = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null;

/** 서비스 운영자 이름(개인 또는 단체). 배포 전에 채우세요. */
export const OPERATOR_NAME = '권도훈';

/** 개인정보 처리방침 시행일 (YYYY-MM-DD). 배포일에 맞춰 채우세요. */
export const PRIVACY_EFFECTIVE_DATE = '2026-12-06';
