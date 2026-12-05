'use client';

import { Download, ImagePlus, Share2 } from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { field, getDictionary, intlLocale, type Locale } from '@/lib/i18n';
import type { Spot, WalkWithRelations } from '@/lib/schema';
import { getThemeStops } from '@/lib/theme';
import Modal from './Modal';

type RatioKey = 'story' | 'feed';

/** 인스타 스토리 9:16 / 피드·X 4:5. 해상도는 가로 1080px 기준 */
const RATIOS: Record<RatioKey, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  feed: { width: 1080, height: 1350 },
};

/** 캔버스에는 웹폰트가 로드되지 않을 수 있어, 한·일·중 글자를 모두 그릴 수 있는 시스템 폰트 스택을 씁니다. */
const FONT_STACK =
  '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans JP", "Noto Sans TC", "Hiragino Sans", "Yu Gothic", "PingFang TC", "Microsoft JhengHei", "Malgun Gothic", system-ui, -apple-system, "Segoe UI", sans-serif';

/** 'course' = 코스 완주 카드, 그 외에는 스팟 id */
const COURSE_TARGET = 'course';

interface PhotoCardModalProps {
  lang: Locale;
  walk: WalkWithRelations;
  /** 스팟 카드에서 열었다면 그 스팟을 미리 선택, 상단 버튼에서 열었다면 null (코스 완주 카드) */
  initialSpot: Spot | null;
  onClose: () => void;
}

interface CardContent {
  eyebrow: string;
  workTitle: string;
  mainTitle: string;
  dateText: string;
}

/** 한국어/일본어/중국어처럼 띄어쓰기가 없는 글자도 글자 단위로 줄바꿈합니다. 넘치면 마지막 줄을 …로 줄입니다. */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const chars = Array.from(text.trim());
  const lines: string[] = [];
  let current = '';
  let index = 0;

  while (index < chars.length) {
    const char = chars[index];
    const candidate = current + char;
    if (ctx.measureText(candidate).width <= maxWidth || current === '') {
      current = candidate;
      index += 1;
      continue;
    }

    // 영어 단어 중간에서 끊기지 않도록, 가능하면 마지막 공백에서 줄바꿈합니다.
    const lastSpace = current.lastIndexOf(' ');
    if (lastSpace > 0 && char !== ' ') {
      const carry = current.slice(lastSpace + 1);
      lines.push(current.slice(0, lastSpace));
      current = carry;
    } else {
      lines.push(current);
      current = '';
      if (char === ' ') index += 1;
    }
    if (lines.length === maxLines) break;
  }

  if (lines.length < maxLines && current !== '') lines.push(current);

  const consumedAll = lines.join('').replace(/\s/g, '').length >= chars.join('').replace(/\s/g, '').length;
  if (!consumedAll && lines.length > 0) {
    let last = lines[lines.length - 1].trimEnd();
    while (last.length > 0 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = Array.from(last).slice(0, -1).join('');
    }
    lines[lines.length - 1] = `${last}…`;
  }
  return lines.slice(0, maxLines);
}

/** 사진을 캔버스 전체에 꽉 채우도록(cover) 가운데 기준으로 잘라서 그립니다. */
function drawCover(ctx: CanvasRenderingContext2D, image: HTMLImageElement, width: number, height: number) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  ctx.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
}

function drawCard(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  ratio: RatioKey,
  stops: [string, string, string],
  content: CardContent,
) {
  const { width, height } = RATIOS[ratio];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d context unavailable');

  const [c1, c2, c3] = stops;
  const margin = 72;
  // 인스타 스토리는 하단 UI(답장 입력창)에 가려지므로 글자를 더 위로 올립니다.
  const bottomPad = ratio === 'story' ? 230 : 96;
  const textWidth = width - margin * 2;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, width, height);
  drawCover(ctx, image, width, height);

  // 위쪽: 워터마크가 잘 보이도록 아주 옅은 어두운 그라데이션
  const top = ctx.createLinearGradient(0, 0, 0, height * 0.22);
  top.addColorStop(0, 'rgba(0,0,0,0.45)');
  top.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, width, height * 0.22);

  // 아래쪽: 작품 대표색(theme_color) 그라데이션
  const gradientStart = height * (ratio === 'story' ? 0.42 : 0.4);
  const bottom = ctx.createLinearGradient(0, gradientStart, 0, height);
  bottom.addColorStop(0, `${c1}00`);
  bottom.addColorStop(0.45, `${c2}b3`);
  bottom.addColorStop(1, `${c3}f5`);
  ctx.fillStyle = bottom;
  ctx.fillRect(0, gradientStart, width, height - gradientStart);

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  // 상단 워터마크
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 44px ${FONT_STACK}`;
  ctx.fillText('WalkHere', margin, ratio === 'story' ? 150 : 110);
  ctx.restore();

  // 하단 텍스트 블록을 아래에서 위로 쌓아 올립니다.
  let y = height - bottomPad;

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = `600 38px ${FONT_STACK}`;
  ctx.fillText(content.dateText, margin, y);
  y -= 38 + 34;

  // 구분선
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(margin, y, 96, 6);
  y -= 6 + 40;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 14;

  // 장소명 (또는 코스 이름): 가장 크게
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 92px ${FONT_STACK}`;
  const mainLines = wrapText(ctx, content.mainTitle, textWidth, 3);
  const mainLineHeight = 112;
  for (let i = mainLines.length - 1; i >= 0; i -= 1) {
    ctx.fillText(mainLines[i], margin, y);
    y -= mainLineHeight;
  }
  y -= 2;

  // 작품 제목
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = `700 48px ${FONT_STACK}`;
  const workLines = wrapText(ctx, content.workTitle, textWidth, 2);
  const workLineHeight = 62;
  for (let i = workLines.length - 1; i >= 0; i -= 1) {
    ctx.fillText(workLines[i], margin, y);
    y -= workLineHeight;
  }
  y -= 10;
  ctx.restore();

  // 맨 위 작은 라벨 (지역 또는 "코스 완주")
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `700 34px ${FONT_STACK}`;
  const eyebrowLines = wrapText(ctx, content.eyebrow.toUpperCase(), textWidth, 1);
  ctx.fillText(eyebrowLines[0] ?? '', margin, y);
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('image load failed'));
    image.src = url;
  });
}

function todayInputValue(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function formatDateText(value: string, lang: Locale): string {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return value;
  return new Intl.DateTimeFormat(intlLocale(lang), { year: 'numeric', month: 'long', day: 'numeric' }).format(
    new Date(year, month - 1, day),
  );
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob returned null'))), 'image/png');
  });
}

/**
 * 성지순례 완주 포토카드 생성기. 사진은 브라우저 안(HTML5 Canvas)에서만 처리되며 서버로 전송되지 않습니다.
 */
export default function PhotoCardModal({ lang, walk, initialSpot, onClose }: PhotoCardModalProps) {
  const t = getDictionary(lang);
  const fileInputId = useId();
  const dateInputId = useId();
  const targetSelectId = useId();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [ratio, setRatio] = useState<RatioKey>('story');
  const [target, setTarget] = useState<string>(initialSpot ? initialSpot.id : COURSE_TARGET);
  const [dateValue, setDateValue] = useState<string>(() => todayInputValue());
  const [canShare, setCanShare] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const stops = useMemo(() => getThemeStops(walk.work.theme_color, walk.slug), [walk.work.theme_color, walk.slug]);

  const content = useMemo<CardContent>(() => {
    const workTitle = field(lang, walk.work, 'title');
    const spot = target === COURSE_TARGET ? null : walk.spots.find((s) => s.id === target) ?? null;
    return {
      eyebrow: spot ? field(lang, walk, 'region') : t.photoCardWholeCourse,
      workTitle,
      mainTitle: spot ? field(lang, spot, 'name') : field(lang, walk, 'title'),
      dateText: formatDateText(dateValue, lang),
    };
  }, [lang, walk, target, dateValue, t.photoCardWholeCourse]);

  // navigator.share(files) 지원 여부는 브라우저에서만 알 수 있으므로 마운트 후에 확인합니다.
  useEffect(() => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return;
    if (typeof navigator.canShare !== 'function') {
      setCanShare(true);
      return;
    }
    try {
      const probe = new File([new Blob(['x'], { type: 'image/png' })], 'probe.png', { type: 'image/png' });
      setCanShare(navigator.canShare({ files: [probe] }));
    } catch {
      setCanShare(false);
    }
  }, []);

  // 모달이 닫힐 때 미리보기용 object URL 을 해제합니다.
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  // 사진/비율/장소/날짜가 바뀔 때마다 캔버스를 다시 그립니다.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    try {
      drawCard(canvas, image, ratio, stops, content);
    } catch (error) {
      console.warn('[WalkHere] photo card render failed', error);
      setMessage(t.photoCardRenderFail);
    }
  }, [image, ratio, stops, content, t.photoCardRenderFail]);

  const handleFileChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;

      const url = URL.createObjectURL(file);
      try {
        const loaded = await loadImage(url);
        if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = url;
        setImage(loaded);
        setMessage(null);
      } catch (error) {
        console.warn('[WalkHere] photo load failed', error);
        URL.revokeObjectURL(url);
        setMessage(t.photoCardRenderFail);
      }
    },
    [t.photoCardRenderFail],
  );

  const fileBaseName = useMemo(() => {
    const spot = target === COURSE_TARGET ? null : walk.spots.find((s) => s.id === target) ?? null;
    return `walkhere-${walk.slug}-${spot ? `spot-${spot.order_index}` : 'course'}-${ratio === 'story' ? '9x16' : '4x5'}`;
  }, [walk.slug, walk.spots, target, ratio]);

  async function handleSave() {
    const canvas = canvasRef.current;
    if (!canvas || !image) {
      setMessage(t.photoCardNeedPhoto);
      return;
    }
    try {
      const blob = await toBlob(canvas);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${fileBaseName}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage(null);
    } catch (error) {
      console.warn('[WalkHere] photo card save failed', error);
      setMessage(t.photoCardRenderFail);
    }
  }

  async function handleShare() {
    const canvas = canvasRef.current;
    if (!canvas || !image) {
      setMessage(t.photoCardNeedPhoto);
      return;
    }
    try {
      const blob = await toBlob(canvas);
      const file = new File([blob], `${fileBaseName}.png`, { type: 'image/png' });
      const data: ShareData = { files: [file], text: t.photoCardShareText };
      if (typeof navigator.canShare === 'function' && !navigator.canShare(data)) {
        setMessage(t.photoCardShareFail);
        return;
      }
      await navigator.share(data);
      setMessage(null);
    } catch (error) {
      // 사용자가 공유 창을 닫은 경우(AbortError)는 오류로 보지 않습니다.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      console.warn('[WalkHere] photo card share failed', error);
      setMessage(t.photoCardShareFail);
    }
  }

  const ratioOptions: Array<{ key: RatioKey; label: string }> = [
    { key: 'story', label: t.photoCardRatioStory },
    { key: 'feed', label: t.photoCardRatioFeed },
  ];

  return (
    <Modal title={t.photoCardTitle} closeLabel={t.close} onClose={onClose}>
      <p className="text-xs leading-relaxed text-slate-500">{t.photoCardPrivacy}</p>

      {/* 미리보기 */}
      <div className="mt-3 flex min-h-40 items-center justify-center rounded-2xl bg-slate-100 p-2">
        {image ? (
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={t.photoCardPreviewAlt}
            className="h-auto max-h-[52vh] w-auto max-w-full rounded-xl shadow"
          />
        ) : (
          <p className="px-4 py-10 text-center text-sm text-slate-500">{t.photoCardEmptyHint}</p>
        )}
      </div>

      {/* 사진 선택 */}
      <div className="mt-3">
        <input
          id={fileInputId}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only peer"
        />
        <label
          htmlFor={fileInputId}
          className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50 peer-focus-visible:ring-2 peer-focus-visible:ring-slate-900"
        >
          <ImagePlus size={16} aria-hidden="true" />
          {image ? t.photoCardChange : t.photoCardUpload}
        </label>
      </div>

      {/* 비율 */}
      <fieldset className="mt-4">
        <legend className="text-xs font-bold text-slate-600">{t.photoCardRatio}</legend>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          {ratioOptions.map((option) => {
            const active = ratio === option.key;
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={active}
                onClick={() => setRatio(option.key)}
                className={`min-h-11 rounded-xl border px-2 text-xs font-bold ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* 카드에 넣을 장소 */}
      <div className="mt-4">
        <label htmlFor={targetSelectId} className="text-xs font-bold text-slate-600">
          {t.photoCardTarget}
        </label>
        <select
          id={targetSelectId}
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
        >
          <option value={COURSE_TARGET}>{t.photoCardWholeCourse}</option>
          {walk.spots.map((spot) => (
            <option key={spot.id} value={spot.id}>
              {spot.order_index}. {field(lang, spot, 'name')}
            </option>
          ))}
        </select>
      </div>

      {/* 방문 날짜 */}
      <div className="mt-4">
        <label htmlFor={dateInputId} className="text-xs font-bold text-slate-600">
          {t.photoCardDate}
        </label>
        <input
          id={dateInputId}
          type="date"
          value={dateValue}
          onChange={(event) => setDateValue(event.target.value || todayInputValue())}
          className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
        />
      </div>

      {message ? (
        <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-800">
          {message}
        </p>
      ) : null}

      {/* 저장 / 공유 */}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={handleSave}
          disabled={!image}
          className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white active:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          <Download size={16} aria-hidden="true" />
          {t.photoCardSave}
        </button>
        {canShare ? (
          <button
            type="button"
            onClick={handleShare}
            disabled={!image}
            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            <Share2 size={16} aria-hidden="true" />
            {t.photoCardShare}
          </button>
        ) : null}
      </div>
    </Modal>
  );
}
