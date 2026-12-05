import { ImageResponse } from 'next/og';
import { getWalkBySlug } from '@/lib/data';
import { defaultLocale, field, getDictionary, isLocale, type Dict, type Locale } from '@/lib/i18n';
import { loadOgFonts, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og';
import type { CourseFormat } from '@/lib/schema';
import { getThemeStops } from '@/lib/theme';

// Edge 에서 실행: 폰트는 Google Fonts 서브셋을 fetch 합니다 (src/lib/og.ts 참고).
export const runtime = 'edge';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

function formatLabel(t: Dict, format: CourseFormat): string {
  switch (format) {
    case 'TRANSIT_MINI':
      return t.courseFormatTransit;
    case 'DRIVE_DAY_TRIP':
      return t.courseFormatDrive;
    default:
      return t.courseFormatWalk;
  }
}

export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang: rawLang, slug } = await params;
  const requested: Locale = isLocale(rawLang) ? rawLang : defaultLocale;
  // 공개된 코스만 공유 카드를 만듭니다 (비공개 초안 정보가 새지 않도록).
  const walk = await getWalkBySlug(slug, false);

  // ko/ja/zh-tw 폰트 로드에 실패하면 영문 문구로 그립니다 (CJK 글자가 □ 로 깨지는 것 방지).
  const requestedT = getDictionary(requested);
  const requestedStrings = walk
    ? [
        field(requested, walk.work, 'title'),
        field(requested, walk, 'title'),
        field(requested, walk, 'region'),
        requestedT.courseFormatWalk,
        requestedT.courseFormatTransit,
        requestedT.courseFormatDrive,
        requestedT.spotsCount,
        requestedT.mediaDrama,
        requestedT.mediaMovie,
      ].join('')
    : '';
  const fontSet = walk ? await loadOgFonts(requested, `${requestedStrings}0123456789WalkHere·`) : null;
  const lang: Locale = fontSet || requested === 'en' ? requested : 'en';
  const t = getDictionary(lang);

  if (!walk) {
    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#0f766e',
            color: '#ffffff',
            fontSize: 96,
            fontWeight: 900,
          }}
        >
          WalkHere
        </div>
      ),
      { ...OG_SIZE },
    );
  }

  const [c1, c2, c3] = getThemeStops(walk.work.theme_color, walk.slug);
  const workTitle = field(lang, walk.work, 'title');
  const walkTitle = field(lang, walk, 'title');
  const region = field(lang, walk, 'region');
  const media = walk.work.media_type === 'movie' ? t.mediaMovie : t.mediaDrama;
  const year = walk.work.release_year !== null ? ` · ${walk.work.release_year}` : '';
  const spotsLine = `${walk.spots.length} ${t.spotsCount}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 72px',
          color: '#ffffff',
          background: `linear-gradient(150deg, ${c1} 0%, ${c2} 55%, ${c3} 100%)`,
          fontFamily: fontSet ? `"${fontSet.family}"` : 'sans-serif',
        }}
      >
        {/* 상단: 브랜드 + 코스 형식 배지 */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ display: 'flex', width: 18, height: 18, borderRadius: 18, background: '#ffffff' }} />
            <div style={{ display: 'flex', fontSize: 30, fontWeight: 900, letterSpacing: -1 }}>WalkHere</div>
          </div>
          <div
            style={{
              display: 'flex',
              padding: '10px 26px',
              borderRadius: 999,
              background: '#ffffff',
              color: '#0f172a',
              fontSize: 28,
              fontWeight: 900,
            }}
          >
            {formatLabel(t, walk.course_format)}
          </div>
        </div>

        {/* 중앙: 에디토리얼 타이포 */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'flex',
              fontSize: 28,
              fontWeight: 500,
              letterSpacing: 4,
              color: 'rgba(255,255,255,0.75)',
              textTransform: 'uppercase',
            }}
          >
            {`${media}${year}`}
          </div>
          <div
            style={{
              display: 'flex',
              marginTop: 14,
              fontSize: workTitle.length > 14 ? 88 : 116,
              fontWeight: 900,
              lineHeight: 1.05,
              letterSpacing: -4,
              wordBreak: 'keep-all',
            }}
          >
            {workTitle}
          </div>
          <div
            style={{
              display: 'flex',
              marginTop: 26,
              fontSize: 38,
              fontWeight: 500,
              lineHeight: 1.3,
              color: 'rgba(255,255,255,0.88)',
              wordBreak: 'keep-all',
            }}
          >
            {walkTitle}
          </div>
        </div>

        {/* 하단: 지역 · 스팟 개수 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            fontSize: 32,
            fontWeight: 900,
          }}
        >
          <div style={{ display: 'flex' }}>{region}</div>
          <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 8, background: 'rgba(255,255,255,0.7)' }} />
          <div style={{ display: 'flex' }}>{spotsLine}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: fontSet?.fonts },
  );
}
