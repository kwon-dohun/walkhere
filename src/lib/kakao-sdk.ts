/**
 * 카카오맵 JS SDK 로더 (코스 지도 WalkMap 과 통합 지도 GlobalMapView 가 함께 씁니다).
 * - autoload=false 로 불러온 뒤 kakao.maps.load 로 라이브러리를 초기화합니다.
 * - libraries=clusterer: 통합 지도의 MarkerClusterer 를 쓰기 위한 라이브러리. SDK 는 페이지당 한 번만
 *   불러오므로 어느 지도가 먼저 열려도 같은 URL(clusterer 포함)을 씁니다.
 */

/** 빌드 시점에 치환되는 공개 앱 키 (카카오 개발자 콘솔의 JavaScript 키) */
export const KAKAO_APP_KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_APP_KEY?.trim() ?? '';

const KAKAO_SDK_SCRIPT_ID = 'walkhere-kakao-maps-sdk';

let sdkPromise: Promise<void> | null = null;

export function loadKakaoSdk(appKey: string): Promise<void> {
  if (sdkPromise) return sdkPromise;

  const promise = new Promise<void>((resolve, reject) => {
    const onReady = () => {
      const kakaoGlobal = window.kakao;
      if (!kakaoGlobal || !kakaoGlobal.maps) {
        reject(new Error('kakao.maps is not available'));
        return;
      }
      kakaoGlobal.maps.load(() => resolve());
    };

    if (window.kakao && window.kakao.maps) {
      onReady();
      return;
    }

    const existing = document.getElementById(KAKAO_SDK_SCRIPT_ID);
    if (existing) {
      existing.addEventListener('load', onReady);
      existing.addEventListener('error', () => reject(new Error('Kakao Maps SDK failed to load')));
      return;
    }

    const script = document.createElement('script');
    script.id = KAKAO_SDK_SCRIPT_ID;
    script.async = true;
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&autoload=false&libraries=clusterer`;
    script.onload = onReady;
    script.onerror = () => {
      script.remove();
      reject(new Error('Kakao Maps SDK failed to load'));
    };
    document.head.appendChild(script);
  });

  sdkPromise = promise;
  // 실패하면 다음 마운트에서 다시 시도할 수 있도록 캐시를 비웁니다.
  promise.catch(() => {
    if (sdkPromise === promise) sdkPromise = null;
  });
  return promise;
}
