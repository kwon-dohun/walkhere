/**
 * 카카오맵 JS SDK 최소 타입 선언 (이 프로젝트에서 사용하는 API 만).
 * SDK 는 런타임에 <script> 로 불러오므로 npm 타입 패키지 없이 직접 선언합니다.
 * 참고: https://apis.map.kakao.com/web/documentation/
 */
declare namespace kakao.maps {
  /** autoload=false 로 SDK 를 불러왔을 때, 지도 라이브러리 로딩이 끝나면 callback 이 호출됩니다. */
  function load(callback: () => void): void;

  class LatLng {
    constructor(latitude: number, longitude: number);
    getLat(): number;
    getLng(): number;
  }

  class LatLngBounds {
    constructor();
    extend(latlng: LatLng): void;
  }

  interface MapOptions {
    center: LatLng;
    level?: number;
  }

  class Map {
    constructor(container: HTMLElement, options: MapOptions);
    setCenter(latlng: LatLng): void;
    setLevel(level: number): void;
    setBounds(
      bounds: LatLngBounds,
      paddingTop?: number,
      paddingRight?: number,
      paddingBottom?: number,
      paddingLeft?: number,
    ): void;
    setZoomable(zoomable: boolean): void;
    relayout(): void;
    addControl(control: ZoomControl, position: number): void;
    getLevel(): number;
    panTo(latlng: LatLng): void;
  }

  class ZoomControl {
    constructor();
  }

  const ControlPosition: {
    TOP: number;
    TOPLEFT: number;
    TOPRIGHT: number;
    LEFT: number;
    RIGHT: number;
    BOTTOM: number;
    BOTTOMLEFT: number;
    BOTTOMRIGHT: number;
  };

  interface CustomOverlayOptions {
    position: LatLng;
    content: string | HTMLElement;
    map?: Map | null;
    xAnchor?: number;
    yAnchor?: number;
    zIndex?: number;
    clickable?: boolean;
  }

  class CustomOverlay {
    constructor(options: CustomOverlayOptions);
    setMap(map: Map | null): void;
    setPosition(position: LatLng): void;
    setZIndex(zIndex: number): void;
  }

  interface PolylineOptions {
    path: LatLng[];
    map?: Map | null;
    strokeWeight?: number;
    strokeColor?: string;
    strokeOpacity?: number;
    strokeStyle?: string;
    zIndex?: number;
  }

  class Polyline {
    constructor(options: PolylineOptions);
    setMap(map: Map | null): void;
  }

  class Size {
    constructor(width: number, height: number);
  }

  class Point {
    constructor(x: number, y: number);
  }

  interface MarkerImageOptions {
    /** 이미지 안에서 좌표에 해당하는 기준점 (핀 끝) */
    offset?: Point;
  }

  class MarkerImage {
    constructor(src: string, size: Size, options?: MarkerImageOptions);
  }

  interface MarkerOptions {
    position: LatLng;
    map?: Map | null;
    image?: MarkerImage;
    title?: string;
    clickable?: boolean;
    zIndex?: number;
  }

  class Marker {
    constructor(options: MarkerOptions);
    setMap(map: Map | null): void;
    getPosition(): LatLng;
  }

  interface ClustererStyle {
    width?: string;
    height?: string;
    background?: string;
    color?: string;
    textAlign?: string;
    lineHeight?: string;
    borderRadius?: string;
    fontWeight?: string;
    fontSize?: string;
    border?: string;
  }

  interface MarkerClustererOptions {
    map: Map;
    markers?: Marker[];
    gridSize?: number;
    averageCenter?: boolean;
    minLevel?: number;
    minClusterSize?: number;
    disableClickZoom?: boolean;
    styles?: ClustererStyle[];
    /** 클러스터 안 마커 개수 구간(오름차순 경계값). 예: [10, 30] 이면 styles 3개를 구간별로 씁니다 */
    calculator?: number[];
  }

  /** libraries=clusterer 로 SDK 를 불러왔을 때만 사용할 수 있습니다. */
  class MarkerClusterer {
    constructor(options: MarkerClustererOptions);
    /** nodraw=true 이면 추가한 뒤 바로 다시 그리지 않습니다 (여러 번 추가·삭제한 다음 redraw() 를 한 번만 호출) */
    addMarkers(markers: Marker[], nodraw?: boolean): void;
    /** 지정한 마커만 클러스터에서 뺍니다 (필터가 바뀔 때 바뀐 마커만 갱신하려고 사용). nodraw 의미는 addMarkers 와 같습니다 */
    removeMarkers(markers: Marker[], nodraw?: boolean): void;
    clear(): void;
    redraw(): void;
    setMap(map: Map | null): void;
  }

  namespace event {
    function addListener(target: object, type: string, handler: (...args: unknown[]) => void): void;
    function removeListener(target: object, type: string, handler: (...args: unknown[]) => void): void;
  }

  interface InfoWindowOptions {
    content?: string | HTMLElement;
    position?: LatLng;
    removable?: boolean;
    zIndex?: number;
  }

  class InfoWindow {
    constructor(options?: InfoWindowOptions);
    open(map: Map): void;
    close(): void;
    setContent(content: string | HTMLElement): void;
    setPosition(position: LatLng): void;
  }
}

interface Window {
  kakao?: typeof kakao;
}
