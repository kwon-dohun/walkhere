/**
 * data/initial-walks.json 과 배치 파일을 읽고 쓰는 공용 도구.
 *
 *  - readValidatedData : Zod 스키마로 검증하되, 병합에는 "원본 객체"를 씁니다.
 *                        (파싱 결과를 쓰면 키 순서가 바뀌고 기본값이 채워져 기존 데이터의 diff 가 생깁니다)
 *  - writeLocalData    : 임시 파일에 먼저 쓰고 이름을 바꿔 저장(중간에 끊겨도 원본이 깨지지 않음) + 선택적 .bak 백업
 */
import { copyFileSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { LocalDataSchema, type LocalData } from '../../src/lib/schema';

export type ReadResult = { ok: true; data: LocalData } | { ok: false; errors: string[] };

export function readValidatedData(filePath: string): ReadResult {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(filePath, 'utf8'));
  } catch (error) {
    return { ok: false, errors: [`JSON 을 읽을 수 없습니다: ${error instanceof Error ? error.message : String(error)}`] };
  }

  const parsed = LocalDataSchema.safeParse(raw);
  if (!parsed.success) {
    const shown = parsed.error.issues.slice(0, 20).map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    if (parsed.error.issues.length > 20) shown.push(`... 외 ${parsed.error.issues.length - 20}건`);
    return { ok: false, errors: shown };
  }
  return { ok: true, data: raw as LocalData };
}

/** 병합 결과가 스키마를 통과하는지 마지막으로 확인합니다 (저장 전). */
export function validateMerged(data: LocalData): string[] {
  const parsed = LocalDataSchema.safeParse(data);
  if (parsed.success) return [];
  const shown = parsed.error.issues.slice(0, 20).map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  if (parsed.error.issues.length > 20) shown.push(`... 외 ${parsed.error.issues.length - 20}건`);
  return shown;
}

/** 병합 전후가 완전히 같은지 (다시 실행했을 때 불필요한 저장·백업을 피하려고) */
export function isSameData(a: LocalData, b: LocalData): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function writeLocalData(filePath: string, data: LocalData, backup: boolean): { backupPath: string | null } {
  let backupPath: string | null = null;
  if (backup && existsSync(filePath)) {
    backupPath = `${filePath}.bak`;
    copyFileSync(filePath, backupPath);
  }
  const tempPath = `${filePath}.tmp`;
  writeFileSync(tempPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  renameSync(tempPath, filePath);
  return { backupPath };
}
