const CARD_FLASH_CLASS = 'walkhere-spot-flash';

/**
 * 스팟 카드(id="spot-{order}")를 잠깐 강조합니다.
 * scroll=true 이면 카드가 보이도록 (바텀시트/패널 안쪽 스크롤 영역에서도) 스크롤합니다.
 */
export function focusSpotCard(order: number, scroll: boolean): void {
  if (typeof document === 'undefined') return;
  const card = document.getElementById(`spot-${order}`);
  if (!card) return;
  if (scroll) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  card.classList.remove(CARD_FLASH_CLASS);
  // 같은 클래스를 다시 붙여도 애니메이션이 재시작되도록 reflow 를 강제합니다.
  void card.offsetWidth;
  card.classList.add(CARD_FLASH_CLASS);
  window.setTimeout(() => card.classList.remove(CARD_FLASH_CLASS), 2400);
}
