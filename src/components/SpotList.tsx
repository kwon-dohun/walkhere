'use client';

import { useCallback, useState } from 'react';
import { field, getDictionary, type Locale } from '@/lib/i18n';
import type { Spot } from '@/lib/schema';
import DriverModal from './DriverModal';
import ReportModal, { type ReportResult } from './ReportModal';
import SpotCard from './SpotCard';
import Toast from './Toast';

interface SpotListProps {
  spots: Spot[];
  lang: Locale;
  /** 검색 정확도를 높이기 위한 지역명 (예: "전북 전주") */
  regionHint: string;
  /** 스팟 카드의 [포토카드 만들기] 버튼 */
  onPhotoCard: (spot: Spot) => void;
  /** 스팟 사이에 세로 연결선(동선)을 그릴지. 촬영지 모음(SPOT_COLLECTION)은 false. 기본 true */
  connected?: boolean;
}

/** 스팟 타임라인 + Show to Driver / 현장 상태 제보 모달 상태 관리 */
export default function SpotList({ spots, lang, regionHint, onPhotoCard, connected = true }: SpotListProps) {
  const t = getDictionary(lang);
  const [driverSpot, setDriverSpot] = useState<Spot | null>(null);
  const [reportSpot, setReportSpot] = useState<Spot | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const closeDriver = useCallback(() => setDriverSpot(null), []);
  const closeReport = useCallback(() => setReportSpot(null), []);
  const dismissToast = useCallback(() => setToast(null), []);

  const handleReportDone = useCallback(
    (result: ReportResult) => {
      if (result === 'error') {
        setToast(t.reportError);
        return;
      }
      setToast(result === 'local' ? t.reportSuccessLocal : t.reportSuccess);
      setReportSpot(null);
    },
    [t],
  );

  return (
    <>
      <ol className="mt-4">
        {spots.map((spot, index) => (
          <SpotCard
            key={spot.id}
            spot={spot}
            lang={lang}
            regionHint={regionHint}
            isLast={!connected || index === spots.length - 1}
            onShowDriver={setDriverSpot}
            onReport={setReportSpot}
            onPhotoCard={onPhotoCard}
          />
        ))}
      </ol>

      {driverSpot ? (
        <DriverModal t={t} nameKo={driverSpot.name_ko} addressKo={driverSpot.address_ko} onClose={closeDriver} />
      ) : null}

      {reportSpot ? (
        <ReportModal
          t={t}
          spotId={reportSpot.id}
          spotName={field(lang, reportSpot, 'name')}
          onClose={closeReport}
          onDone={handleReportDone}
        />
      ) : null}

      {toast ? <Toast message={toast} onDismiss={dismissToast} /> : null}
    </>
  );
}
