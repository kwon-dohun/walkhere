/**
 * OpenGraph 이미지(next/og) 공용 유틸. 홈 이미지는 Edge, 코스 이미지는 Node.js 런타임에서 실행됩니다.
 *
 * CJK 폰트 처리 (한국어 / 일본어 / 번체 중국어):
 *  - Edge 에서는 파일 시스템 폰트를 읽을 수 없으므로 Google Fonts(Noto Sans KR / JP / TC)를 fetch 합니다.
 *  - 전체 폰트(수 MB) 대신 실제로 그릴 글자만 담은 서브셋을 받도록 `text=` 파라미터를 씁니다.
 *  - UA 헤더 없이 CSS 를 요청하면 TTF 주소가 내려옵니다 (satori 는 woff2 를 지원하지 않음).
 *  - 폰트를 받지 못하면(오프라인, 차단 등) null 을 돌려주고, 호출한 쪽이 영문 문구로 대체합니다.
 *    (CJK 를 폰트 없이 그리면 두부(□)로 깨지므로 영문 폴백이 안전합니다.)
 */

import type { Locale } from './i18n';

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = 'image/png';

export interface OgFont {
  name: string;
  data: ArrayBuffer;
  weight: 500 | 900;
  style: 'normal';
}

const FETCH_TIMEOUT_MS = 4000;

/** 언어별 Google Fonts 패밀리. 영어(en)는 폰트를 받지 않고 기본 sans-serif 로 그립니다. */
const FONT_FAMILY_BY_LOCALE: Record<Locale, string | null> = {
  ko: 'Noto Sans KR',
  ja: 'Noto Sans JP',
  'zh-tw': 'Noto Sans TC',
  en: null,
};

export interface OgFontSet {
  family: string;
  fonts: OgFont[];
}

async function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function loadOneWeight(family: string, text: string, weight: 500 | 900): Promise<OgFont | null> {
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`;
    const cssRes = await fetchWithTimeout(cssUrl);
    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const match = /src:\s*url\(([^)]+)\)\s*format\('(?:opentype|truetype)'\)/.exec(css);
    if (!match) return null;
    const fontRes = await fetchWithTimeout(match[1].replace(/^['"]|['"]$/g, ''));
    if (!fontRes.ok) return null;
    return { name: family, data: await fontRes.arrayBuffer(), weight, style: 'normal' };
  } catch {
    return null;
  }
}

/**
 * 해당 언어의 폰트(두 굵기 500/900)를 받아 돌려줍니다. 영어이거나 하나라도 받지 못하면 null 입니다.
 * null 이면 호출한 쪽이 영어 문구 + 기본 폰트로 대체해야 합니다 (CJK 글자가 □ 로 깨지는 것 방지).
 */
export async function loadOgFonts(lang: Locale, text: string): Promise<OgFontSet | null> {
  const family = FONT_FAMILY_BY_LOCALE[lang];
  if (!family) return null;
  // 중복 글자를 제거해 요청 URL 을 짧게 유지합니다.
  const unique = Array.from(new Set(Array.from(text))).join('');
  const [regular, black] = await Promise.all([loadOneWeight(family, unique, 500), loadOneWeight(family, unique, 900)]);
  if (!regular || !black) return null;
  return { family, fonts: [regular, black] };
}
