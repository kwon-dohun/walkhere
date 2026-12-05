/** 코스 상세 바텀시트 상수 (vaul snapPoints 와 지도 여백 계산이 함께 씁니다) */
export const SHEET_SNAP_POINTS = [0.35, 0.65, 0.95] as const;
/** 시트 전체 높이 (dvh). snapPoints 는 이 높이에 대한 비율입니다. */
export const SHEET_HEIGHT_DVH = 92;
/** 시트 상단 고정 영역(드래그 핸들 20px + 제목 줄 64px) */
export const SHEET_HEADER_PX = 84;
/** 핀을 누르면 시트를 최소 이 높이까지 올립니다 */
export const SHEET_MID_SNAP = SHEET_SNAP_POINTS[1];
