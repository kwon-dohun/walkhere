'use client';

import { useState } from 'react';
import Modal from './Modal';
import { isMissing } from '@/lib/geo';
import type { Dict } from '@/lib/i18n';

interface DriverModalProps {
  t: Dict;
  nameKo: string;
  addressKo: string | null;
  onClose: () => void;
}

/** 외국인 방문객이 택시 기사님께 보여주는 풀스크린 모달 (큰 한국어 장소명 + 도로명 주소) */
export default function DriverModal({ t, nameKo, addressKo, onClose }: DriverModalProps) {
  const [copied, setCopied] = useState(false);
  const addressAvailable = !isMissing(addressKo);

  async function handleCopy() {
    const text = addressAvailable ? `${nameKo}\n${addressKo}` : nameKo;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.warn('[WalkHere] clipboard copy failed', error);
    }
  }

  return (
    <Modal title={t.driverTitle} closeLabel={t.close} onClose={onClose} fullscreen>
      <p className="text-2xl font-semibold text-amber-300 sm:text-3xl">{t.driverPlease}</p>
      <p className="mt-1 text-base text-white/70">{t.driverPleaseEn}</p>

      <p className="mt-10 text-5xl font-extrabold leading-tight sm:text-7xl">{nameKo}</p>

      {addressAvailable ? (
        <p className="mt-8 max-w-2xl text-2xl font-bold leading-snug sm:text-4xl">{addressKo}</p>
      ) : (
        <p className="mt-8 max-w-md text-base text-white/60">{t.driverNoAddress}</p>
      )}

      <button
        type="button"
        onClick={handleCopy}
        className="mt-10 rounded-full bg-white px-6 py-3 text-base font-bold text-black hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
      >
        {copied ? t.copied : t.copy}
      </button>
    </Modal>
  );
}
