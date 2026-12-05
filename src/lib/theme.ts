/**
 * 공식 스틸컷/포스터 대신 사용하는 작품 대표색 그라데이션.
 * works.theme_color(#rrggbb)가 있으면 그 색을, 없으면 seed(slug) 해시로 정한 색을 씁니다.
 */

export function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function parseHex(hex: string): [number, number, number] | null {
  const match = /^#([0-9a-fA-F]{6})$/.exec(hex);
  if (!match) return null;
  const n = parseInt(match[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** color 를 black 쪽으로 amount(0~1)만큼 섞습니다 */
function darken([r, g, b]: [number, number, number], amount: number): string {
  const f = 1 - amount;
  return `rgb(${clamp(r * f)} ${clamp(g * f)} ${clamp(b * f)})`;
}

export interface ThemeGradient {
  /** CSS background 값 */
  background: string;
  /** 단색이 필요할 때(예: 포커스 링) 쓰는 대표색 */
  base: string;
}

export function getThemeGradient(themeColor: string | null | undefined, seed: string): ThemeGradient {
  const rgb = themeColor ? parseHex(themeColor) : null;
  if (rgb) {
    const base = `rgb(${rgb[0]} ${rgb[1]} ${rgb[2]})`;
    return {
      base,
      background: `linear-gradient(150deg, ${base} 0%, ${darken(rgb, 0.35)} 55%, ${darken(rgb, 0.7)} 100%)`,
    };
  }
  const hue = hashString(seed) % 360;
  const base = `hsl(${hue} 55% 42%)`;
  return {
    base,
    background: `linear-gradient(150deg, ${base} 0%, hsl(${(hue + 30) % 360} 60% 28%) 55%, hsl(${(hue + 50) % 360} 65% 16%) 100%)`,
  };
}

function toHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => clamp(v).toString(16).padStart(2, '0')).join('')}`;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
  };
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

/**
 * OG 이미지(satori)용 그라데이션 색 3개를 #rrggbb 로 돌려줍니다.
 * satori 는 공백 구분 rgb()/hsl() 표기를 안정적으로 파싱하지 못해 hex 만 씁니다.
 */
export function getThemeStops(themeColor: string | null | undefined, seed: string): [string, string, string] {
  const rgb = themeColor ? parseHex(themeColor) : null;
  if (rgb) {
    const mix = (amount: number) => {
      const f = 1 - amount;
      return toHex(rgb[0] * f, rgb[1] * f, rgb[2] * f);
    };
    return [toHex(rgb[0], rgb[1], rgb[2]), mix(0.35), mix(0.7)];
  }
  const hue = hashString(seed) % 360;
  const at = (h: number, sat: number, light: number) => {
    const [r, g, b] = hslToRgb(h % 360, sat, light);
    return toHex(r, g, b);
  };
  return [at(hue, 0.55, 0.42), at(hue + 30, 0.6, 0.28), at(hue + 50, 0.65, 0.16)];
}
