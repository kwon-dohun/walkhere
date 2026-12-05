/**
 * 결정적 ID / 키 도구.
 *  - uuidV5     : 같은 입력이면 항상 같은 UUID. CSV 를 다시 가져와도 DB 행이 중복 생성되지 않습니다.
 *  - shortHash  : slug 에 쓰는 짧은 영숫자 해시
 *  - normalizeKey: 작품명·장소명 비교용 정규화 (공백·기호 제거, 소문자)
 */
import { createHash } from 'node:crypto';

/** WalkHere 전용 고정 네임스페이스 (UUID v5 의 입력). 바꾸면 이전에 만든 ID 와 달라지므로 바꾸지 마세요. */
const WALKHERE_NAMESPACE = '6f1d5f0e-8c3a-4b7e-9a52-3c4d7e1f2a90';

export function uuidV5(name: string): string {
  const namespaceBytes = Buffer.from(WALKHERE_NAMESPACE.replace(/-/g, ''), 'hex');
  const digest = createHash('sha1').update(namespaceBytes).update(name, 'utf8').digest();
  const bytes = Buffer.from(digest.subarray(0, 16));
  bytes[6] = (bytes[6] & 0x0f) | 0x50; // version 5
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 4122 variant
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function shortHash(name: string, length = 10): string {
  return createHash('sha1').update(name, 'utf8').digest('hex').slice(0, length);
}

/** 비교용 키: NFKC 정규화 -> 소문자 -> 글자/숫자만 남김 (공백, 괄호, 특수문자 제거) */
export function normalizeKey(text: string): string {
  return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}
