// JS для групи cards: обране, «додати до запиту», лічильник кількості, опції товару, видалення, поділитися
function toggle(btn) {
  const on = !btn.classList.contains('is-active');
  btn.classList.toggle('is-active', on);
  btn.setAttribute('aria-pressed', String(on));
  return on;
}

export default function init() {
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;

    // Обране (сердечко)
    const fav = t.closest('[data-fav-toggle]');
    if (fav) {
      e.preventDefault();
      toggle(fav);
      return;
    }

    // Додати до запиту (кошик) — з необов'язковою зміною підпису
    const req = t.closest('[data-request-toggle]');
    if (req) {
      e.preventDefault();
      const on = toggle(req);
      const label = req.querySelector('[data-request-label]');
      if (label && req.dataset.labelOn) label.textContent = on ? req.dataset.labelOn : req.dataset.labelOff;
      return;
    }

    // Лічильник кількості
    const qtyBtn = t.closest('[data-qty-minus], [data-qty-plus]');
    if (qtyBtn) {
      const box = qtyBtn.closest('[data-qty]');
      const out = box && box.querySelector('[data-qty-value]');
      if (!out) return;
      const cur = parseInt(out.textContent, 10) || 1;
      const next = qtyBtn.hasAttribute('data-qty-plus') ? cur + 1 : Math.max(1, cur - 1);
      // синхронізуємо всі лічильники картки (десктоп + мобайл)
      const card = box.closest('[data-cart-item]') || box;
      card.querySelectorAll('[data-qty-value]').forEach((el) => { el.textContent = String(next); });
      return;
    }

    // Опції товару (модель / контейнери)
    const opt = t.closest('[data-option]');
    if (opt) {
      const group = opt.closest('[data-option-group]');
      if (!group) return;
      group.querySelectorAll('[data-option]').forEach((o) => o.classList.toggle('is-active', o === opt));
      const val = group.querySelector('[data-option-value]');
      if (val) val.textContent = opt.textContent.trim();
      return;
    }

    // Видалення з кошика / вибраного
    const rm = t.closest('[data-cart-remove], [data-fav-remove]');
    if (rm) {
      const item = rm.closest('[data-cart-item], [data-fav-item]');
      if (item && !item.closest('.kit-block')) item.remove();
      else if (item) item.classList.toggle('is-disabled');
      return;
    }

    // Поділитися: Web Share API або копіювання посилання
    const share = t.closest('[data-share]');
    if (share) {
      const url = window.location.href;
      if (navigator.share) navigator.share({ url }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
      return;
    }

    // Закрити картку «Звʼязатися з фахівцем»
    const close = t.closest('[data-specialist-close]');
    if (close) {
      const card = close.closest('.card-specialist');
      if (card) card.hidden = true;
    }
  });
}
