/**
 * 비공개 초안 코스 미리보기 (?preview=true)
 *
 * - 홈과 코스 상세 페이지에서 searchParams.preview 가 정확히 "true" 일 때만 초안 코스를 포함합니다.
 * - 미리보기 페이지는 검색 엔진에 노출하지 않도록 noindex 를 설정합니다.
 * - 초안 데이터는 로컬 JSON(data/initial-walks.json)에서 읽습니다. (DB 의 RLS 는 비공개 코스를 막습니다)
 */

export const PREVIEW_PARAM = 'preview';

type SearchParamValue = string | string[] | undefined;

export function isPreviewParam(value: SearchParamValue): boolean {
  const first = Array.isArray(value) ? value[0] : value;
  return first === 'true';
}

/** 미리보기 모드이면 경로 뒤에 ?preview=true 를 붙입니다 (링크가 미리보기 상태를 유지하도록). */
export function withPreview(path: string, preview: boolean): string {
  return preview ? `${path}?${PREVIEW_PARAM}=true` : path;
}
