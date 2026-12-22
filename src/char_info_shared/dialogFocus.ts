import type { ObjectDirective } from 'vue';

// Vue runs in the script iframe. Dialogs live in ST shadow roots or the editor iframe.
const cleanup = new WeakMap<HTMLElement, () => void>();
const controls = 'button, input, select, textarea, a[href], summary, iframe, [tabindex], [contenteditable="true"]';

export const vDialogFocus: ObjectDirective<HTMLElement, () => void> = {
  mounted(dialog, { value: dismiss }) {
    const doc = dialog.ownerDocument;
    const previous = (doc.activeElement?.shadowRoot?.activeElement ?? doc.activeElement) as HTMLElement | null;
    const focus = () => dialog.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || dialog.querySelector('dialog[open]')) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        dismiss();
      } else if (event.key === 'Tab') {
        const candidates = Array.from(dialog.querySelectorAll<HTMLElement>(controls)).filter(
          el =>
            el.tabIndex >= 0 &&
            !el.matches(':disabled') &&
            !el.closest('[inert]') &&
            el.checkVisibility({ visibilityProperty: true }),
        );
        const first = candidates[0];
        const last = candidates.at(-1);
        if (!first || event.target === dialog || event.target === (event.shiftKey ? first : last)) {
          event.preventDefault();
          ((event.shiftKey ? last : first) ?? dialog).focus();
        }
      }
    };
    const contain = (event: FocusEvent) => {
      if (dialog.isConnected && !dialog.closest('[inert]') && !event.composedPath().includes(dialog)) focus();
    };
    // A click on non-interactive content or a hidden step can leave focus on the iframe body.
    const restore = (event: FocusEvent) => {
      if (event.relatedTarget) return;
      queueMicrotask(() => {
        if (
          dialog.isConnected &&
          !dialog.closest('[inert]') &&
          doc.activeElement === doc.body &&
          !dialog.querySelector('[role="dialog"][aria-modal="true"], dialog[open]')
        )
          focus();
      });
    };
    dialog.addEventListener('focusout', restore);
    dialog.addEventListener('keydown', onKey);
    // The draggable library allows pointer interaction with chat. Only modal layers own focus.
    if (dialog.getAttribute('aria-modal') === 'true') doc.addEventListener('focusin', contain);
    focus();
    cleanup.set(dialog, () => {
      doc.removeEventListener('focusin', contain);
      dialog.removeEventListener('focusout', restore);
      dialog.removeEventListener('keydown', onKey);
      if (previous?.isConnected && previous !== doc.body) previous.focus({ preventScroll: true });
    });
  },
  updated(dialog) {
    // Switching wizard steps can remove the button that held focus.
    if (
      dialog.getAttribute('aria-modal') === 'true' &&
      dialog.ownerDocument.activeElement === dialog.ownerDocument.body
    ) {
      dialog.focus({ preventScroll: true });
    }
  },
  unmounted(dialog) {
    cleanup.get(dialog)?.();
    cleanup.delete(dialog);
  },
};
