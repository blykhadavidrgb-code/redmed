// =====================================================
// Modals — універсальна система модальних вікон
//   <button data-modal-open="consult">…</button>
//   <div class="modal" id="modal-consult" aria-hidden="true">
//     <div class="modal__overlay" data-modal-close></div>
//     <div class="modal__window" role="dialog" aria-modal="true">… <button data-modal-close>×</button></div>
//   </div>
// Закриття: ×, клік по overlay, Esc. Блокування скролу (body.is-locked),
// focus trap, повернення фокусу. На ≤767px — bottom sheet (див. _modal.scss).
// Footer-акордеон (мобільний): [data-footer-toggle]
// =====================================================

const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

let current = null; // активна модалка
let lastFocused = null; // елемент, на який повертаємо фокус
const ANIM_MS = 300;

function getModal(id) {
  if (!id) return null;
  return document.getElementById(id.startsWith('modal-') ? id : `modal-${id}`);
}

function focusables(modal) {
  return [...modal.querySelectorAll(FOCUSABLE)].filter(
    (el) => el.offsetParent !== null || el === document.activeElement
  );
}

function onKeydown(e) {
  if (!current) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeModal();
    return;
  }
  if (e.key !== 'Tab') return;
  const items = focusables(current);
  if (!items.length) {
    e.preventDefault();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  if (e.shiftKey && (document.activeElement === first || !current.contains(document.activeElement))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

/** Відкрити модалку за id ("consult" або "modal-consult"). */
export function openModal(id, trigger = document.activeElement) {
  const modal = getModal(id);
  if (!modal) return;
  if (current && current !== modal) closeModal({ restoreFocus: false });

  lastFocused = trigger instanceof HTMLElement ? trigger : null;
  current = modal;
  clearTimeout(modal._hideTimer);
  modal.hidden = false;
  modal.setAttribute('aria-hidden', 'false');
  // reflow, щоб спрацював transition
  void modal.offsetWidth;
  modal.classList.add('is-open');
  document.body.classList.add('is-locked');
  document.addEventListener('keydown', onKeydown);

  const win = modal.querySelector('.modal__window') || modal;
  const target = modal.querySelector('[autofocus]') || focusables(modal).find((el) => !el.matches('[data-modal-close].modal__overlay')) || win;
  if (target === win && !win.hasAttribute('tabindex')) win.setAttribute('tabindex', '-1');
  requestAnimationFrame(() => target.focus({ preventScroll: true }));
  modal.dispatchEvent(new CustomEvent('modal:open', { bubbles: true }));
}

/** Закрити активну модалку. */
export function closeModal({ restoreFocus = true } = {}) {
  const modal = current;
  if (!modal) return;
  current = null;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  modal._hideTimer = setTimeout(() => {
    if (!modal.classList.contains('is-open')) modal.hidden = true;
  }, ANIM_MS);
  document.body.classList.remove('is-locked');
  document.removeEventListener('keydown', onKeydown);
  if (restoreFocus && lastFocused && document.contains(lastFocused)) {
    lastFocused.focus({ preventScroll: true });
  }
  lastFocused = null;
  modal.dispatchEvent(new CustomEvent('modal:close', { bubbles: true }));
}

function initFooterAccordion() {
  document.querySelectorAll('[data-footer-toggle]').forEach((btn) => {
    if (btn.dataset.footerReady) return;
    btn.dataset.footerReady = '1';
    btn.addEventListener('click', () => {
      const group = btn.closest('.footer__col');
      if (!group) return;
      const open = !group.classList.contains('is-open');
      group.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });
}

function initSeoText() {
  document.querySelectorAll('[data-seo-text]').forEach((box) => {
    const scroller = box.querySelector('.seo-text__scroll');
    if (!scroller || box.dataset.seoReady) return;
    box.dataset.seoReady = '1';
    const update = () => {
      box.classList.toggle('is-end', scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2);
    };
    scroller.addEventListener('scroll', update, { passive: true });
    update();
  });
}

export default function init() {
  // Початковий стан: закриті модалки приховані
  document.querySelectorAll('.modal:not(.modal--static)').forEach((m) => {
    if (!m.classList.contains('is-open')) {
      m.hidden = true;
      m.setAttribute('aria-hidden', 'true');
    }
  });

  if (!document.documentElement.dataset.modalsReady) {
    document.documentElement.dataset.modalsReady = '1';
    document.addEventListener('click', (e) => {
      const opener = e.target.closest('[data-modal-open]');
      if (opener) {
        e.preventDefault();
        openModal(opener.dataset.modalOpen, opener);
        return;
      }
      const closer = e.target.closest('[data-modal-close]');
      if (closer && current && current.contains(closer)) {
        e.preventDefault();
        closeModal();
      }
    });
  }

  initFooterAccordion();
  initSeoText();
}
