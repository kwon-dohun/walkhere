/**
 * 어드민 화면(클라이언트)과 API 라우트(서버)가 함께 쓰는 타입·검증 스키마.
 * 순수 데이터만 있으므로 어느 쪽에서 import 해도 안전합니다 (비밀 키 없음).
 */
import { z } from 'zod';
import type { ReportType, SiteStatus } from './schema';

/**
 * 제보 유형 → spots.site_status 자동 반영 규칙.
 * wrong_location / other 는 상태값으로 바꿀 수 없으므로 자동 반영 대상이 아닙니다 (사람이 데이터를 직접 고쳐야 함).
 */
export const REPORT_TO_SITE_STATUS: Partial<Record<ReportType, SiteStatus>> = {
  preserved: 'preserved',
  changed_business: 'changed_business',
  exterior_only: 'exterior_only',
  set_removed: 'set_removed',
};

export const REPORT_ACTIONS = ['apply', 'review', 'dismiss'] as const;
export type ReportAction = (typeof REPORT_ACTIONS)[number];
/** apply: 스팟에 반영 + 처리 완료 / review: 반영 없이 확인 완료 / dismiss: 기각 */
export const ReportActionSchema = z.object({ action: z.enum(REPORT_ACTIONS) });

export const REQUEST_STATUSES = ['NEW', 'REVIEWED', 'DONE'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const RequestUpdateSchema = z
  .object({
    status: z.enum(REQUEST_STATUSES).optional(),
    admin_note: z.string().max(1000).nullable().optional(),
  })
  .refine((value) => value.status !== undefined || value.admin_note !== undefined, {
    message: 'status 또는 admin_note 가 필요합니다',
  });

export const LoginSchema = z.object({ password: z.string().min(1).max(200) });

export const IdSchema = z.string().uuid();

/** 목록 API 가 돌려주는 제보 한 건 */
export interface AdminReport {
  id: string;
  spotId: string;
  reportType: ReportType;
  message: string | null;
  status: string;
  resolved: boolean;
  createdAt: string;
  spotName: string | null;
  walkSlug: string | null;
  walkTitle: string | null;
  currentSiteStatus: SiteStatus | null;
  lastVerifiedAt: string | null;
  /** apply 시 spots.site_status 로 들어갈 값. null 이면 자동 반영 불가 */
  applicableStatus: SiteStatus | null;
}

/** 목록 API 가 돌려주는 코스 요청 한 건 */
export interface AdminRequest {
  id: string;
  workTitle: string;
  region: string | null;
  note: string | null;
  lang: string;
  status: RequestStatus;
  adminNote: string | null;
  createdAt: string;
}
