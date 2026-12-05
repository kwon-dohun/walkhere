import type { Locale } from './i18n';
import { DAY_CODES, type DayCode } from './schema';

/** Intl 이 돌려주는 영문 약어 -> DayCode */
const SHORT_TO_CODE: Record<string, DayCode> = {
  Mon: 'MON',
  Tue: 'TUE',
  Wed: 'WED',
  Thu: 'THU',
  Fri: 'FRI',
  Sat: 'SAT',
  Sun: 'SUN',
};

const KO_DAY: Record<DayCode, string> = {
  MON: '월',
  TUE: '화',
  WED: '수',
  THU: '목',
  FRI: '금',
  SAT: '토',
  SUN: '일',
};

const JA_DAY: Record<DayCode, string> = {
  MON: '月',
  TUE: '火',
  WED: '水',
  THU: '木',
  FRI: '金',
  SAT: '土',
  SUN: '日',
};

const ZH_DAY: Record<DayCode, string> = {
  MON: '一',
  TUE: '二',
  WED: '三',
  THU: '四',
  FRI: '五',
  SAT: '六',
  SUN: '日',
};

const EN_DAY_PLURAL: Record<DayCode, string> = {
  MON: 'Mondays',
  TUE: 'Tuesdays',
  WED: 'Wednesdays',
  THU: 'Thursdays',
  FRI: 'Fridays',
  SAT: 'Saturdays',
  SUN: 'Sundays',
};

/**
 * 한국 시간(KST, Asia/Seoul) 기준 오늘의 요일 코드.
 * 사용자의 기기 시간대와 관계없이 항상 한국 요일을 돌려줍니다.
 */
export function getKstDayCode(now: Date = new Date()): DayCode {
  const short = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', weekday: 'short' }).format(now);
  return SHORT_TO_CODE[short] ?? 'MON';
}

/** 한국 시간(KST) 기준 오늘 날짜 "YYYY-MM-DD" (last_verified_at 에 넣는 값) */
export function getKstDateString(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** closed_days 를 월요일 시작 순서로 정렬 (중복 제거) */
export function sortClosedDays(days: readonly DayCode[]): DayCode[] {
  return DAY_CODES.filter((code) => days.includes(code));
}

/** 오늘(KST)이 휴무 요일에 포함되는지. closed_days 가 null/빈 배열이면 false */
export function isClosedToday(closedDays: readonly DayCode[] | null, today: DayCode): boolean {
  return closedDays !== null && closedDays.includes(today);
}

/**
 * 주의 배지 문구.
 *  ko: "매주 월요일 휴무" / "매주 월·화요일 휴무"
 *  en: "Closed Mondays" / "Closed Mondays & Tuesdays"
 *  ja: "毎週月曜休業" / "毎週月・火曜休業"
 *  zh-tw: "每週一公休" / "每週一、二公休"
 * 휴무일이 없거나(null, []) 하나도 없으면 null.
 */
export function formatClosedDays(closedDays: readonly DayCode[] | null, lang: Locale): string | null {
  if (closedDays === null || closedDays.length === 0) return null;
  const days = sortClosedDays(closedDays);

  if (lang === 'ko') {
    return `매주 ${days.map((d) => KO_DAY[d]).join('·')}요일 휴무`;
  }

  if (lang === 'ja') {
    return `毎週${days.map((d) => JA_DAY[d]).join('・')}曜休業`;
  }
  if (lang === 'zh-tw') {
    return `每週${days.map((d) => ZH_DAY[d]).join('、')}公休`;
  }

  const names = days.map((d) => EN_DAY_PLURAL[d]);
  const joined = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
  return `Closed ${joined}`;
}
