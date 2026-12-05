'use client';

import { useEffect } from 'react';

/** 프로덕션에서만 간단한 서비스 워커(/sw.js)를 등록합니다. */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('[WalkHere] service worker registration failed', error);
    });
  }, []);

  return null;
}
