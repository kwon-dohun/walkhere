'use client';

import { useCallback, useSyncExternalStore } from 'react';

/**
 * 저장한 코스(북마크) - localStorage 기반.
 *
 * - 저장 형태: walk id 문자열 배열(JSON), 최근에 저장한 것이 앞.
 * - useSyncExternalStore 를 써서 서버/하이드레이션 단계에서는 항상 빈 목록을 보고,
 *   마운트 후에 실제 값으로 바뀌므로 SSR 하이드레이션 불일치가 생기지 않습니다.
 * - localStorage 를 쓸 수 없는 환경(사생활 보호 모드 등)에서는 메모리에만 저장합니다.
 */

const STORAGE_KEY = 'walkhere:saved-walks:v1';
const EMPTY: readonly string[] = Object.freeze([]);

let current: readonly string[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function parse(raw: string | null): readonly string[] {
  if (!raw) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return EMPTY;
    const ids = value.filter((v): v is string => typeof v === 'string' && v.length > 0);
    return Object.freeze(Array.from(new Set(ids)));
  } catch {
    return EMPTY;
  }
}

function loadFromStorage(): void {
  try {
    current = parse(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    // 저장소 접근 불가: 메모리 값 유지
  }
  loaded = true;
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

function persist(next: readonly string[]): void {
  current = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 저장 실패해도 현재 세션에서는 메모리 값으로 동작합니다.
  }
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  // 다른 탭에서 바뀐 경우 반영
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    loadFromStorage();
    emit();
  };
  window.addEventListener('storage', onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function getSnapshot(): readonly string[] {
  if (!loaded) loadFromStorage();
  return current;
}

function getServerSnapshot(): readonly string[] {
  return EMPTY;
}

/** 하이드레이션이 끝난 뒤에만 true */
function subscribeNoop(): () => void {
  return () => undefined;
}

export function toggleSavedWalk(walkId: string): void {
  if (!loaded) loadFromStorage();
  const exists = current.includes(walkId);
  persist(exists ? current.filter((id) => id !== walkId) : [walkId, ...current]);
}

export interface UseSavedWalks {
  /** 저장한 walk id (최근 저장 순) */
  savedIds: readonly string[];
  isSaved: (walkId: string) => boolean;
  toggle: (walkId: string) => void;
  /** localStorage 값을 읽은 뒤에만 true. false 인 동안은 빈 상태 화면 대신 스켈레톤을 보여주세요. */
  ready: boolean;
}

export function useSavedWalks(): UseSavedWalks {
  const savedIds = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const ready = useSyncExternalStore(subscribeNoop, () => true, () => false);

  const isSaved = useCallback((walkId: string) => savedIds.includes(walkId), [savedIds]);
  const toggle = useCallback((walkId: string) => toggleSavedWalk(walkId), []);

  return { savedIds, isSaved, toggle, ready };
}
