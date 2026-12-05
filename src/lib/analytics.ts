import * as amplitude from '@amplitude/analytics-browser';

const API_KEY = process.env.NEXT_PUBLIC_AMPLITUDE_API_KEY;
let started = false;

/**
 * 이용 통계 이벤트. 키가 없거나 브라우저가 Do Not Track 이면 아무것도 하지 않습니다.
 * 이름·연락처 등 개인정보는 속성에 넣지 않습니다. (자동 수집은 끄고 아래 직접 보내는 이벤트만 보냅니다)
 */
export function track(event: string, props?: Record<string, string | boolean | number>) {
  if (!API_KEY || typeof window === 'undefined' || navigator.doNotTrack === '1') return;
  if (!started) {
    amplitude.init(API_KEY, {
      defaultTracking: false,
      serverZone: process.env.NEXT_PUBLIC_AMPLITUDE_ZONE === 'EU' ? 'EU' : 'US',
    });
    started = true;
  }
  amplitude.track(event, props);
}
