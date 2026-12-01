// JS для групи forms: лічильник, маска телефону, випадаючий список, чипи,
// завантаження файлу, перемикач мови, sticky-хедер
const MAX_FILE_MB = 20;

/** Лічильник кількості [data-qty] */
function initQty(root) {
  root.querySelectorAll('[data-qty]').forEach((qty) => {
    const input = qty.querySelector('[data-qty-input]');
    const minus = qty.querySelector('[data-qty-minus]');
    const plus = qty.querySelector('[data-qty-plus]');
    if (!input) return;
    const min = () => Number(input.min || 1);
    const max = () => (input.max ? Number(input.max) : Infinity);
    const sync = () => {
      let v = parseInt(input.value, 10);
      if (Number.isNaN(v)) v = min();
      v = Math.min(Math.max(v, min()), max());
      input.value = v;
      input.style.width = `${String(v).length + 1}ch`;
      if (minus) minus.disabled = v <= min();
      if (plus) plus.disabled = v >= max();
    };
    minus?.addEventListener('click', () => { input.value = Number(input.value) - 1; sync(); input.dispatchEvent(new Event('change', { bubbles: true })); });
    plus?.addEventListener('click', () => { input.value = Number(input.value) + 1; sync(); input.dispatchEvent(new Event('change', { bubbles: true })); });
    input.addEventListener('change', sync);
    sync();
  });
}

/** Маска телефону: +38 (000) 000 00 00 — префікс +38 виведено окремо, у полі «(000) 000 00 00» */
function formatPhone(raw) {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('380')) d = d.slice(2);
  else if (d.startsWith('38') && d.length > 10) d = d.slice(2);
  d = d.slice(0, 10);
  if (!d) return '';
  let out = `(${d.slice(0, 3)}`;
  if (d.length >= 3) out += ')';
  if (d.length > 3) out += ` ${d.slice(3, 6)}`;
  if (d.length > 6) out += ` ${d.slice(6, 8)}`;
  if (d.length > 8) out += ` ${d.slice(8, 10)}`;
  return out;
}
function initPhoneMask(root) {
  root.querySelectorAll('[data-phone-mask]').forEach((input) => {
    const apply = () => {
      const formatted = formatPhone(input.value);
      if (input.value !== formatted) input.value = formatted;
      const field = input.closest('.field');
      if (field && field.classList.contains('is-error') && input.value.replace(/\D/g, '').length === 10) {
        field.classList.remove('is-error');
      }
    };
    input.addEventListener('input', apply);
    input.addEventListener('blur', () => {
      const field = input.closest('.field');
      const len = input.value.replace(/\D/g, '').length;
      if (field && input.required) field.classList.toggle('is-error', len > 0 && len < 10);
    });
    if (input.value && !/^\(0{3}\)/.test(input.value)) apply();
  });
}

/** Закриття відкритих спливаючих елементів по кліку поза ними / Esc */
const openers = new Set();
function closeAll(except) {
  openers.forEach((close) => close !== except && close());
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-dropdown], [data-lang]')) closeAll();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });

/** Випадаючий список у полі [data-dropdown] */
function initDropdown(root) {
  root.querySelectorAll('[data-dropdown]').forEach((dd) => {
    const toggle = dd.querySelector('[data-dropdown-toggle]');
    const valueEl = dd.querySelector('[data-dropdown-value]');
    const hidden = dd.querySelector('[data-dropdown-input]');
    if (!toggle) return;
    const close = () => { dd.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); };
    openers.add(close);
    toggle.addEventListener('click', () => {
      const open = !dd.classList.contains('is-open');
      closeAll(close);
      dd.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    });
    dd.querySelectorAll('.field__option').forEach((opt) => {
      opt.addEventListener('click', () => {
        dd.querySelectorAll('.field__option').forEach((o) => o.classList.toggle('is-selected', o === opt));
        if (valueEl) valueEl.textContent = opt.textContent;
        if (hidden) hidden.value = opt.dataset.value || opt.textContent;
        dd.classList.add('is-filled');
        dd.classList.remove('is-error');
        close();
      });
    });
  });
}

/** Чипи-перемикачі [data-chip] */
function initChips(root) {
  root.querySelectorAll('[data-chip]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const on = !chip.classList.contains('is-active');
      chip.classList.toggle('is-active', on);
      chip.setAttribute('aria-pressed', String(on));
    });
  });
}

/** Завантаження файлу [data-upload] */
function initUpload(root) {
  root.querySelectorAll('[data-upload]').forEach((box) => {
    const input = box.querySelector('[data-upload-input]');
    const title = box.querySelector('[data-upload-title]');
    const hint = box.querySelector('[data-upload-hint]');
    if (!input) return;
    const initial = { title: title?.textContent, hint: hint?.textContent };
    ['dragenter', 'dragover'].forEach((t) => box.addEventListener(t, () => box.classList.add('is-active')));
    ['dragleave', 'drop'].forEach((t) => box.addEventListener(t, () => box.classList.remove('is-active')));
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (!file) {
        box.classList.remove('upload--file', 'is-error');
        if (title) title.textContent = initial.title;
        if (hint) hint.textContent = initial.hint;
        return;
      }
      const mb = file.size / 1024 / 1024;
      const tooBig = mb > MAX_FILE_MB;
      box.classList.toggle('upload--file', !tooBig);
      box.classList.toggle('is-error', tooBig);
      if (title) title.textContent = tooBig ? initial.title : file.name;
      if (hint) hint.textContent = tooBig ? `Файл більший за ${MAX_FILE_MB} МБ` : `${Math.max(mb, 0.01).toFixed(mb < 1 ? 2 : 0)} МБ`;
    });
  });
}

/** Перемикач мови [data-lang] */
function initLang(root) {
  root.querySelectorAll('[data-lang]').forEach((lang) => {
    const toggle = lang.querySelector('[data-lang-toggle]');
    if (!toggle) return;
    const close = () => { lang.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); };
    openers.add(close);
    toggle.addEventListener('click', () => {
      const open = !lang.classList.contains('is-open');
      closeAll(close);
      lang.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    });
    lang.querySelectorAll('[data-lang-item]').forEach((item) => {
      item.addEventListener('click', () => {
        lang.querySelectorAll('[data-lang-item]').forEach((i) => {
          i.classList.toggle('is-active', i === item);
          i.setAttribute('aria-selected', String(i === item));
        });
        document.dispatchEvent(new CustomEvent('lang:change', { detail: { lang: item.dataset.langItem } }));
        close();
      });
    });
  });
}

/** Sticky-хедер: тінь після прокрутки */
function initHeader() {
  const header = document.querySelector('[data-header]:not(.header--static)');
  if (!header) return;
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 4);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

export default function init(root = document) {
  initQty(root);
  initPhoneMask(root);
  initDropdown(root);
  initChips(root);
  initUpload(root);
  initLang(root);
  initHeader();
}
