// O Phaser e o DOM compartilham o teclado. Um painel aberto recebe a navegação
// antes dos atalhos de exploração, inclusive Espaço nos botões e setas nos sliders.
export function installOverlayKeyboard(root: HTMLElement): void {
  const openPanel = () => root.querySelector<HTMLElement>('.modal-backdrop.open, .dialogue-box.open');
  const controls = (panel: HTMLElement) => Array.from(panel.querySelectorAll<HTMLElement>(
    'button:not(:disabled),input:not(:disabled),[tabindex="0"]',
  )).filter(el => el.getClientRects().length > 0);

  let previous: HTMLElement | null = null;
  let opener: HTMLElement | null = null;
  let focusedTestId: string | undefined;
  root.addEventListener('focusin', e => {
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    if (openPanel()) focusedTestId = target.dataset.testid;
    else opener = target;
  });
  function syncFocus(): void {
    const panel = openPanel();
    if (panel && !panel.contains(document.activeElement)) {
      const buttons = controls(panel);
      const same = previous === panel && focusedTestId
        ? buttons.find(el => el.dataset.testid === focusedTestId) : undefined;
      const target = same ?? panel.querySelector<HTMLElement>('.is-focused') ?? buttons[0];
      target?.focus();
    } else if (!panel && previous && opener?.isConnected) {
      opener.focus({ preventScroll: true });
    }
    previous = panel;
  }
  new MutationObserver(syncFocus).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

  document.addEventListener('keydown', e => {
    const panel = openPanel();
    if (!panel) return;
    if (e.key === 'Escape') return;
    if (e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      const items = controls(panel);
      if (!items.length) return;
      const index = items.indexOf(document.activeElement as HTMLElement);
      items[(index + (e.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
      return;
    }
    if (document.activeElement?.classList.contains('dialogue-spoken')) {
      e.stopPropagation();
      return;
    }
    if (panel.classList.contains('dialogue-mode') && /^(ArrowDown|ArrowUp|[sSwW1-9]|Enter| )$/.test(e.key)) return;
    if (panel.querySelector('[data-testid="backpack-modal"]') && ['r','m'].includes(e.key.toLowerCase())) return;
    if (e.key !== 'F5' && e.key !== 'F3') e.stopPropagation();
  }, true);
}
