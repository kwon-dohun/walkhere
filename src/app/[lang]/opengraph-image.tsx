import { ImageResponse } from 'next/og';
import { defaultLocale, getDictionary, isLocale, type Locale } from '@/lib/i18n';
import { loadOgFonts, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og';

// Edge 에서 실행: 폰트는 Google Fonts 서브셋을 fetch 합니다 (src/lib/og.ts 참고).
export const runtime = 'edge';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  const requested: Locale = isLocale(rawLang) ? rawLang : defaultLocale;

  // ko/ja/zh-tw 폰트를 받지 못하면 영문 카드로 대체합니다 (CJK 글자가 □ 로 깨지는 것 방지).
  const requestedTexts = getDictionary(requested);
  const fontSet = await loadOgFonts(requested, `${requestedTexts.siteTagline}${requestedTexts.exploreHeadline}WalkHere`);
  const lang: Locale = fontSet || requested === 'en' ? requested : 'en';
  const t = getDictionary(lang);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          color: '#ffffff',
          background: 'linear-gradient(150deg, #0f766e 0%, #134e4a 55%, #042f2e 100%)',
          fontFamily: fontSet ? `"${fontSet.family}"` : 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 22,
              height: 22,
              borderRadius: 22,
              background: '#ffffff',
              display: 'flex',
            }}
          />
          <div style={{ display: 'flex', fontSize: 34, fontWeight: 900, letterSpacing: -1 }}>WalkHere</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'flex',
              fontSize: 92,
              fontWeight: 900,
              lineHeight: 1.1,
              letterSpacing: -3,
              wordBreak: 'keep-all',
            }}
          >
            {t.exploreHeadline}
          </div>
          <div
            style={{
              display: 'flex',
              marginTop: 28,
              fontSize: 34,
              fontWeight: 500,
              color: 'rgba(255,255,255,0.8)',
              wordBreak: 'keep-all',
            }}
          >
            {t.siteTagline}
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: fontSet?.fonts },
  );
}
