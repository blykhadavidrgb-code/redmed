// =====================================================
// Каталог (catalog.html) і категорія (category.html) — клієнтська логіка на демо-даних
// src/js/data/catalog-data.js: пошук, фільтри (чекбокси, діапазони, слайдер ціни), чіпи обраних
// фільтрів, сортування, вигляд сітка/список (localStorage), пагінація + «Показувати по», лічильник.
// Обране / «Додати до запиту» на картках обробляє сховище src/js/pages/cart.js (data-product-* атрибути).
// =====================================================
import {
  PRODUCTS, DIRECTIONS, BRANDS, CONTAINERS, PORTS, FORCES, SORTS, PRICE_RANGE,
} from '../data/catalog-data.js';

const VIEW_KEY = 'redmed:catalog-view';
const MQ_SHEET = '(max-width: 1023px)';
const MQ_MOBILE = '(max-width: 767px)';

const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const num = (v) => {
  const n = parseInt(String(v || '').replace(/\D/g, ''), 10);
  return Number.isFinite(n) ? n : null;
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const plural = (n, one, few, many) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};
const store = {
  get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* приватний режим */ } },
};

const OPTIONS = {
  brand: BRANDS.map((b) => ({ id: b.id, name: `${b.name} (${b.country})`, chip: b.name })),
  container: CONTAINERS,
  port: PORTS,
  force: FORCES,
};
const MATCH = {
  brand: (p, v) => v.has(p.brand),
  container: (p, v) => p.params.container.some((c) => v.has(c)),
  port: (p, v) => v.has(p.params.port),
  force: (p, v) => FORCES.some((f) => v.has(f.id) && p.params.force > 0 && p.params.force >= f.min && p.params.force <= f.max),
};

const emptyFilters = () => ({
  brand: new Set(), container: new Set(), port: new Set(), force: new Set(),
  speedFrom: null, speedTo: null, priceFrom: null, priceTo: null,
});
const cloneFilters = (f) => ({
  ...f, brand: new Set(f.brand), container: new Set(f.container), port: new Set(f.port), force: new Set(f.force),
});
const countFilters = (f) => {
  let n = f.brand.size + f.container.size + f.port.size + f.force.size;
  if (f.speedFrom !== null || f.speedTo !== null) n += 1;
  if (f.priceFrom !== null || f.priceTo !== null) n += 1;
  return n;
};

export default function init() {
  const root = document.querySelector('[data-catalog]');
  if (!root) return;

  const mode = root.dataset.catalog; // all | category
  const grid = root.querySelector('[data-catalog-grid]');
  const empty = root.querySelector('[data-catalog-empty]');
  const pager = root.querySelector('[data-catalog-pager]');
  const pagNav = root.querySelector('[data-catalog-pagination]');
  const countEl = root.querySelector('[data-catalog-count]');
  const statusEl = root.querySelector('[data-catalog-status]');
  const perPageSel = root.querySelector('[data-catalog-per-page]');
  const searchForm = root.querySelector('[data-catalog-search]');
  const searchInput = searchForm?.querySelector('input');
  const chipsBox = root.querySelector('[data-catalog-chips]');
  const chipsList = root.querySelector('[data-chips-list]');
  const filtersEl = root.querySelector('[data-catalog-filters]');
  const form = root.querySelector('[data-filters-form]');
  const topEl = root.querySelector('[data-catalog-top]');
  const tpl = (name) => root.querySelector(`template[data-card-tpl="${name}"]`);
  const icon = (name) => root.querySelector(`template[data-icon-tpl="${name}"]`)?.innerHTML || '';

  const mqSheet = window.matchMedia(MQ_SHEET);
  const mqMobile = window.matchMedia(MQ_MOBILE);

  const state = {
    q: '',
    sort: 'popular',
    view: store.get(VIEW_KEY) === 'list' ? 'list' : 'grid',
    page: 1,
    perPage: parseInt(root.dataset.perPage, 10) || 16,
    filters: emptyFilters(),
    dir: null,
  };

  // ---------- Напрям (catalog.html?dir=lab): підкатегорії замість напрямів ----------
  if (mode === 'all') {
    const key = new URLSearchParams(window.location.search).get('dir');
    const dir = DIRECTIONS.find((d) => d.key === key);
    if (dir) {
      state.dir = dir.key;
      const title = root.querySelector('[data-catalog-title]');
      if (title) title.textContent = dir.name;
      document.title = `${dir.name} — RedMed`;
      const cur = root.querySelector('[data-catalog-crumb-current]');
      if (cur) {
        const li = cur.closest('li');
        const link = document.createElement('a');
        link.href = './catalog.html';
        link.textContent = 'Каталог';
        cur.replaceWith(link);
        li.removeAttribute('aria-current');
        const sep = li.querySelector('.catalog-crumbs__sep');
        const next = document.createElement('li');
        next.className = 'catalog-crumbs__item';
        next.setAttribute('aria-current', 'page');
        next.innerHTML = `${sep ? sep.outerHTML : ''}<span>${esc(dir.name)}</span>`;
        li.after(next);
      }
      const dirsList = root.querySelector('[data-catalog-dirs]');
      if (dirsList && dir.sub) {
        dirsList.innerHTML = dir.sub.map((s) => `<li><a class="catalog-dir" href="./category.html"><img class="catalog-dir__img" src="${s.img}" alt="" width="247" height="180" loading="lazy" /><span class="catalog-dir__title">${s.title}</span></a></li>`).join('');
      }
    }
  }

  const base = state.dir ? PRODUCTS.filter((p) => p.dir === state.dir) : PRODUCTS;

  // ---------- Фільтрація / сортування ----------
  function matches(p, f, skip) {
    for (const key of Object.keys(MATCH)) {
      if (key !== skip && f[key].size && !MATCH[key](p, f[key])) return false;
    }
    if (f.speedFrom !== null && !(p.params.speed && p.params.speed >= f.speedFrom)) return false;
    if (f.speedTo !== null && !(p.params.speed && p.params.speed <= f.speedTo)) return false;
    if (f.priceFrom !== null && p.price < f.priceFrom) return false;
    if (f.priceTo !== null && p.price > f.priceTo) return false;
    return true;
  }
  function matchesQuery(p) {
    if (!state.q) return true;
    const brand = BRANDS.find((b) => b.id === p.brand);
    const hay = `${p.title} ${p.category} ${brand ? brand.name : ''}`.toLowerCase();
    return state.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
  }
  function getList() {
    const list = base.filter((p) => matchesQuery(p) && matches(p, state.filters));
    const by = {
      popular: (a, b) => b.pop - a.pop,
      new: (a, b) => b.date.localeCompare(a.date),
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      name: (a, b) => a.title.localeCompare(b.title, 'uk'),
    }[state.sort];
    return list.sort(by);
  }

  // ---------- Картки (розмітка кіту card-product з <template>) ----------
  function card(p) {
    const list = state.view === 'list' && !mqMobile.matches;
    const t = tpl(list ? 'list' : 'grid');
    const el = t.content.firstElementChild.cloneNode(true);
    el.dataset.productId = p.id;
    el.dataset.productTitle = p.title;
    el.dataset.productImg = p.img;
    el.dataset.productHref = p.href;
    const img = el.querySelector('.card-product__img');
    img.src = p.img;
    img.alt = p.title;
    const a = el.querySelector('.card-product__title a');
    a.textContent = p.title;
    a.href = p.href;
    a.title = p.title;
    el.querySelector('.card-product__more').href = p.href;
    const catEl = el.querySelector('.card-product__category');
    if (catEl) catEl.textContent = p.category;
    if (list) {
      const btn = el.querySelector('.card-product__cart');
      btn.classList.add('card-product__cart--label');
      btn.dataset.labelOn = 'Додано до запиту';
      btn.dataset.labelOff = 'Додати до запиту';
      btn.innerHTML = `${icon('basket')}<span data-request-label>Додати до запиту</span>`;
    }
    return el;
  }

  // ---------- Пагінація ----------
  function pageItems(cur, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const set = new Set([1, total, cur, cur - 1, cur + 1]);
    if (cur <= 3) [2, 3, 4].forEach((n) => set.add(n));
    if (cur >= total - 2) [total - 1, total - 2, total - 3].forEach((n) => set.add(n));
    const nums = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
    const out = [];
    nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) out.push('…'); out.push(n); });
    return out;
  }
  function renderPagination(total) {
    if (!pagNav) return;
    pagNav.hidden = total <= 1;
    if (total <= 1) { pagNav.innerHTML = ''; return; }
    const chev = icon('chevron');
    const cur = state.page;
    const pages = pageItems(cur, total).map((n) => (n === '…'
      ? '<span class="pagination__dots" aria-hidden="true"><span></span><span></span><span></span></span>'
      : `<button class="pagination__page${n === cur ? ' is-active' : ''}" type="button" data-page="${n}"${n === cur ? ' aria-current="page"' : ''} aria-label="Сторінка ${n}">${n}</button>`)).join('');
    pagNav.innerHTML = `<button class="pagination__arrow pagination__arrow--prev" type="button" data-page="${cur - 1}" aria-label="Попередня сторінка"${cur === 1 ? ' disabled' : ''}>${chev}</button>`
      + `<div class="pagination__pages">${pages}</div>`
      + `<button class="pagination__arrow pagination__arrow--next" type="button" data-page="${cur + 1}" aria-label="Наступна сторінка"${cur === total ? ' disabled' : ''}>${chev}</button>`;
  }

  // ---------- Рендер ----------
  function render() {
    const list = getList();
    const total = Math.max(1, Math.ceil(list.length / state.perPage));
    state.page = Math.min(Math.max(1, state.page), total);
    const start = (state.page - 1) * state.perPage;
    const items = list.slice(start, start + state.perPage);

    const isList = state.view === 'list' && !mqMobile.matches;
    grid.classList.toggle('cat-grid--list', isList);
    const frag = document.createDocumentFragment();
    items.forEach((p) => frag.appendChild(card(p)));
    grid.replaceChildren(frag);

    if (empty) empty.hidden = list.length > 0;
    if (pager) pager.hidden = list.length === 0;
    if (countEl) {
      countEl.textContent = list.length
        ? `${start + 1}–${start + items.length} з ${list.length} ${plural(list.length, 'товару', 'товарів', 'товарів')}`
        : '';
    }
    if (statusEl) statusEl.textContent = `Знайдено ${list.length} ${plural(list.length, 'товар', 'товари', 'товарів')}`;
    renderPagination(total);
    renderChips();
    renderCounts();
  }

  function scrollToTop() {
    if (!topEl) return;
    const y = topEl.getBoundingClientRect().top + window.scrollY - 100;
    if (window.scrollY > y) window.scrollTo({ top: y, behavior: 'smooth' });
  }

  // ---------- Сортування ----------
  const sortBox = root.querySelector('[data-catalog-sort]');
  if (sortBox) {
    const toggle = sortBox.querySelector('[data-sort-toggle]');
    const menu = sortBox.querySelector('[data-sort-menu]');
    const value = sortBox.querySelector('[data-sort-value]');
    menu.innerHTML = SORTS.map((s) => `<li><button class="cat-sort__option${s.id === state.sort ? ' is-active' : ''}" type="button" role="option" aria-selected="${s.id === state.sort}" data-sort="${s.id}">${s.name}</button></li>`).join('');
    const setOpen = (open) => {
      sortBox.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', () => setOpen(!sortBox.classList.contains('is-open')));
    menu.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-sort]');
      if (!opt) return;
      state.sort = opt.dataset.sort;
      state.page = 1;
      value.textContent = opt.textContent;
      menu.querySelectorAll('[data-sort]').forEach((o) => {
        o.classList.toggle('is-active', o === opt);
        o.setAttribute('aria-selected', String(o === opt));
      });
      setOpen(false);
      toggle.focus();
      render();
    });
    document.addEventListener('click', (e) => { if (!sortBox.contains(e.target)) setOpen(false); });
    sortBox.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setOpen(false); toggle.focus(); } });
  }

  // ---------- Вигляд: сітка / список ----------
  const viewBtns = root.querySelectorAll('[data-view]');
  const syncView = () => viewBtns.forEach((b) => {
    const on = b.dataset.view === state.view;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  viewBtns.forEach((b) => b.addEventListener('click', () => {
    if (state.view === b.dataset.view) return;
    state.view = b.dataset.view;
    store.set(VIEW_KEY, state.view);
    syncView();
    render();
  }));
  syncView();
  mqMobile.addEventListener('change', render);

  // ---------- Пошук ----------
  if (searchForm) {
    let t;
    searchForm.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(t); state.q = searchInput.value.trim(); state.page = 1; render(); });
    searchInput.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => { state.q = searchInput.value.trim(); state.page = 1; render(); }, 200);
    });
  }

  // ---------- Пагінація / к-сть на сторінці ----------
  pagNav?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-page]');
    if (!b || b.disabled) return;
    state.page = parseInt(b.dataset.page, 10);
    render();
    scrollToTop();
  });
  perPageSel?.addEventListener('change', () => {
    state.perPage = parseInt(perPageSel.value, 10);
    const v = perPageSel.closest('label')?.querySelector('[data-select-value]');
    if (v) v.textContent = perPageSel.value;
    state.page = 1;
    render();
  });

  // ---------- Фільтри ----------
  function renderOptions() {
    if (!form) return;
    const check = icon('check');
    Object.entries(OPTIONS).forEach(([key, opts]) => {
      const box = form.querySelector(`[data-filter-options="${key}"]`);
      if (!box) return;
      box.innerHTML = opts.map((o) => `<label class="cat-check"><input class="cat-check__input" type="checkbox" name="${key}" value="${o.id}" /><span class="cat-check__box" aria-hidden="true">${check}</span><span class="cat-check__label">${esc(o.name)}</span>${key === 'brand' ? `<span class="cat-check__count" data-count="${o.id}"></span>` : ''}</label>`).join('');
    });
  }

  // Кількість товарів для кожного виробника з урахуванням інших фільтрів
  function renderCounts() {
    if (!form) return;
    const f = mqSheet.matches ? readForm() : state.filters;
    form.querySelectorAll('[data-count]').forEach((el) => {
      const id = el.dataset.count;
      el.textContent = base.filter((p) => p.brand === id && matchesQuery(p) && matches(p, f, 'brand')).length;
    });
  }

  function readForm() {
    const f = emptyFilters();
    if (!form) return f;
    Object.keys(OPTIONS).forEach((key) => {
      form.querySelectorAll(`input[name="${key}"]:checked`).forEach((i) => f[key].add(i.value));
    });
    ['speedFrom', 'speedTo', 'priceFrom', 'priceTo'].forEach((n) => { f[n] = num(form.elements[n]?.value); });
    if (f.priceFrom !== null && f.priceFrom <= PRICE_RANGE.min) f.priceFrom = null;
    if (f.priceTo !== null && f.priceTo >= PRICE_RANGE.max) f.priceTo = null;
    return f;
  }

  function writeForm(f) {
    if (!form) return;
    Object.keys(OPTIONS).forEach((key) => {
      form.querySelectorAll(`input[name="${key}"]`).forEach((i) => { i.checked = f[key].has(i.value); });
    });
    ['speedFrom', 'speedTo', 'priceFrom', 'priceTo'].forEach((n) => {
      if (form.elements[n]) form.elements[n].value = f[n] !== null ? fmt(f[n]) : '';
    });
    syncSlider();
  }

  // Слайдер ціни ↔ поля «від/до»
  const slider = form?.querySelector('[data-price-slider]');
  const sMin = slider?.querySelector('[data-slider-min]');
  const sMax = slider?.querySelector('[data-slider-max]');
  const sFill = slider?.querySelector('[data-slider-fill]');
  function paintSlider() {
    if (!slider) return;
    const span = PRICE_RANGE.max - PRICE_RANGE.min;
    const a = ((+sMin.value - PRICE_RANGE.min) / span) * 100;
    const b = ((+sMax.value - PRICE_RANGE.min) / span) * 100;
    sFill.style.left = `${a}%`;
    sFill.style.right = `${100 - b}%`;
  }
  function syncSlider() {
    if (!slider) return;
    sMin.value = num(form.elements.priceFrom.value) ?? PRICE_RANGE.min;
    sMax.value = num(form.elements.priceTo.value) ?? PRICE_RANGE.max;
    paintSlider();
  }
  if (slider) {
    const onSlide = (e) => {
      if (+sMin.value > +sMax.value) {
        if (e.target === sMin) sMin.value = sMax.value; else sMax.value = sMin.value;
      }
      form.elements.priceFrom.value = +sMin.value > PRICE_RANGE.min ? fmt(sMin.value) : '';
      form.elements.priceTo.value = +sMax.value < PRICE_RANGE.max ? fmt(sMax.value) : '';
      paintSlider();
    };
    sMin.addEventListener('input', onSlide);
    sMax.addEventListener('input', onSlide);
    // Тягнемо той повзунок, що ближчий до курсора
    slider.addEventListener('pointerdown', (e) => {
      const r = slider.getBoundingClientRect();
      const v = PRICE_RANGE.min + ((e.clientX - r.left) / r.width) * (PRICE_RANGE.max - PRICE_RANGE.min);
      const nearMax = Math.abs(v - sMax.value) < Math.abs(v - sMin.value);
      sMax.style.zIndex = nearMax ? 3 : 2;
      sMin.style.zIndex = nearMax ? 2 : 3;
    });
  }

  function applyFilters(f) {
    state.filters = cloneFilters(f);
    state.page = 1;
    render();
  }

  // Кількість активних фільтрів: лічильники в заголовку та на кнопці «Фільтри»
  function renderFilterCount() {
    const staged = mqSheet.matches && filtersEl?.classList.contains('is-open') ? readForm() : state.filters;
    const applied = countFilters(state.filters);
    root.querySelectorAll('[data-filters-count]').forEach((el) => {
      const n = el.closest('.cat-filters') ? countFilters(staged) : applied;
      el.textContent = n;
      el.hidden = n === 0;
    });
  }

  function renderChips() {
    renderFilterCount();
    if (!chipsBox) return;
    const f = state.filters;
    const chips = [];
    Object.keys(OPTIONS).forEach((key) => {
      f[key].forEach((id) => {
        const o = OPTIONS[key].find((x) => x.id === id);
        if (o) chips.push({ key, id, label: o.chip || o.name });
      });
    });
    const range = (from, to, unit) => [from !== null ? `від ${fmt(from)}` : '', to !== null ? `до ${fmt(to)}` : ''].filter(Boolean).join(' ') + unit;
    if (f.speedFrom !== null || f.speedTo !== null) chips.push({ key: 'speed', label: range(f.speedFrom, f.speedTo, ' об/хв') });
    if (f.priceFrom !== null || f.priceTo !== null) chips.push({ key: 'price', label: range(f.priceFrom, f.priceTo, ' ₴') });
    chipsBox.hidden = chips.length === 0;
    const close = icon('close');
    chipsList.innerHTML = chips.map((c) => `<li><button class="cat-chip" type="button" data-chip-key="${c.key}" data-chip-id="${c.id || ''}" aria-label="Прибрати фільтр: ${esc(c.label)}">${esc(c.label.charAt(0).toUpperCase() + c.label.slice(1))}${close}</button></li>`).join('');
  }

  chipsList?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-chip-key]');
    if (!b) return;
    const f = cloneFilters(state.filters);
    const { chipKey: key, chipId: id } = b.dataset;
    if (key === 'speed') { f.speedFrom = null; f.speedTo = null; } else if (key === 'price') { f.priceFrom = null; f.priceTo = null; } else f[key].delete(id);
    writeForm(f);
    applyFilters(f);
  });

  root.querySelectorAll('[data-filters-reset]').forEach((b) => b.addEventListener('click', () => {
    const inSheet = b.closest('.cat-filters') && mqSheet.matches;
    writeForm(emptyFilters());
    if (inSheet) { renderCounts(); renderFilterCount(); return; } // у шторці — до «Застосувати»
    if (searchInput && b.closest('[data-catalog-empty]')) { searchInput.value = ''; state.q = ''; }
    applyFilters(emptyFilters());
  }));

  if (form) {
    renderOptions();
    let t;
    const onChange = (e) => {
      if (e.target.classList.contains('cat-num__input')) {
        const n = num(e.target.value);
        if (e.type === 'change') e.target.value = n !== null ? fmt(n) : '';
        if (/^price/.test(e.target.name)) syncSlider();
      }
      if (mqSheet.matches) { renderCounts(); renderFilterCount(); return; }
      clearTimeout(t);
      t = setTimeout(() => applyFilters(readForm()), e.type === 'input' && e.target.type === 'text' ? 400 : 0);
    };
    form.addEventListener('change', onChange);
    form.addEventListener('input', (e) => { if (e.target.type === 'text') onChange(e); });
    form.addEventListener('submit', (e) => { e.preventDefault(); applyFilters(readForm()); closeSheet(); });
  }

  // ---------- Шторка фільтрів (≤1023px) ----------
  const openBtn = root.querySelector('[data-filters-open]');
  let lastFocus = null;
  function openSheet() {
    if (!filtersEl) return;
    writeForm(state.filters);
    lastFocus = document.activeElement;
    filtersEl.classList.add('is-open');
    document.documentElement.classList.add('is-locked');
    document.body.style.overflow = 'hidden';
    openBtn?.setAttribute('aria-expanded', 'true');
    filtersEl.querySelector('.cat-filters__panel')?.setAttribute('aria-modal', 'true');
    renderCounts();
    renderFilterCount();
    filtersEl.querySelector('.cat-filters__panel')?.focus();
  }
  function closeSheet(restore = false) {
    if (!filtersEl || !filtersEl.classList.contains('is-open')) return;
    if (restore) writeForm(state.filters);
    filtersEl.classList.remove('is-open');
    document.documentElement.classList.remove('is-locked');
    document.body.style.overflow = '';
    openBtn?.setAttribute('aria-expanded', 'false');
    filtersEl.querySelector('.cat-filters__panel')?.setAttribute('aria-modal', 'false');
    renderCounts();
    renderFilterCount();
    lastFocus?.focus?.();
  }
  openBtn?.addEventListener('click', openSheet);
  root.querySelectorAll('[data-filters-close]').forEach((b) => b.addEventListener('click', () => closeSheet(true)));
  root.querySelector('[data-filters-apply]')?.addEventListener('click', () => {
    applyFilters(readForm());
    closeSheet();
    scrollToTop();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(true); });
  mqSheet.addEventListener('change', () => { closeSheet(true); });

  // Свайп шторки вниз за «ручку»
  const handle = filtersEl?.querySelector('.cat-filters__handle');
  if (handle) {
    let y0 = null;
    handle.parentElement.addEventListener('touchstart', (e) => {
      if (e.target.closest('.cat-filters__body')) return;
      y0 = e.touches[0].clientY;
    }, { passive: true });
    handle.parentElement.addEventListener('touchend', (e) => {
      if (y0 !== null && e.changedTouches[0].clientY - y0 > 80) closeSheet(true);
      y0 = null;
    });
  }

  render();
}
