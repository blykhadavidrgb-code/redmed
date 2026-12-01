// =====================================================
// Мультипошук (Figma 661:23200)
// 1) Живий пошук у хедері: [data-search] у .header → випадаючі результати [data-search-pop]
//    (min 2 символи, debounce, підсвітка збігу, стрілки ↑↓, Enter, Esc, клік поза — закрити)
// 2) ≤1279px: кнопка [data-search-open] відкриває поле під хедером з тими ж результатами
// 3) search.html?q=… — сторінка результатів [data-search-page]
// Дані: src/js/data/search-data.js (мок; на бекенді — відповідь API тієї ж форми)
// =====================================================
import { searchAll } from '../data/search-data.js';
import { createSlider } from '../kit/navigation.js';

const MIN_CHARS = 2;
const DEBOUNCE = 180;
const SEARCH_URL = './search.html';

// ---------- helpers ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Обгортає збіги слів запиту в <mark class="search-hl"> (текст екранується) */
export function highlight(text, query) {
  const words = String(query || '').trim().split(/\s+/).filter((w) => w.length >= 1).map(reEsc);
  if (!words.length) return esc(text);
  const re = new RegExp(`(${words.join('|')})`, 'gi');
  return String(text).split(re).map((part, i) => (i % 2 ? `<mark class="search-hl">${esc(part)}</mark>` : esc(part))).join('');
}

/** Українська множина: plural(5, ['пропозиція', 'пропозиції', 'пропозицій']) */
export function plural(n, [one, few, many]) {
  const m10 = n % 10; const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

const searchHref = (q) => `${SEARCH_URL}?q=${encodeURIComponent(q.trim())}`;

function tpl(name) {
  const t = document.querySelector(`template[data-search-tpl="${name}"]`);
  return t ? t.content.firstElementChild : null;
}

// ---------- рендер елементів з розмітки компонентів UI-кіту ----------
function buildCategory(item, q) {
  const base = tpl('category');
  if (!base) return null;
  const el = base.cloneNode(true);
  el.href = item.href;
  el.setAttribute('data-search-item', '');
  const img = el.querySelector('img');
  if (img) { img.src = item.image; img.alt = ''; img.loading = 'lazy'; }
  // текстовий вузол назви → span з підсвіткою
  [...el.childNodes].forEach((n) => { if (n.nodeType === 3) n.remove(); });
  const title = document.createElement('span');
  title.className = 'search-cat__title';
  title.innerHTML = highlight(item.title, q);
  el.append(title);
  return el;
}

function buildProduct(item, q, tplName) {
  const base = tpl(tplName);
  if (!base) return null;
  const el = base.cloneNode(true);
  el.classList.add('slider__slide');
  const img = el.querySelector('.card-product__img');
  if (img) { img.src = item.image; img.alt = item.title; }
  const link = el.querySelector('.card-product__title a');
  if (link) { link.href = item.href; link.innerHTML = highlight(item.title, q); link.setAttribute('data-search-item', ''); link.title = item.title; }
  const more = el.querySelector('.card-product__more');
  if (more) { more.href = item.href; more.setAttribute('aria-label', `Детальніше: ${item.title}`); }
  return el;
}

function buildArticle(item, q) {
  const base = tpl('article');
  if (!base) return null;
  const el = base.cloneNode(true);
  el.querySelector('.search-article__title').innerHTML = highlight(item.title, q);
  el.querySelector('.search-article__meta').textContent = item.meta;
  const more = el.querySelector('.search-article__more');
  more.href = item.href;
  more.setAttribute('data-search-item', '');
  more.setAttribute('aria-label', `Читати: ${item.title}`);
  return el;
}

/**
 * Заповнює групи [data-search-group] у root.
 * opts: { productTpl, articlesLimit }
 */
function renderGroups(root, res, q, opts = {}) {
  const builders = {
    categories: (it) => buildCategory(it, q),
    products: (it) => buildProduct(it, q, opts.productTpl || 'product'),
    articles: (it) => buildArticle(it, q),
  };
  Object.keys(builders).forEach((key) => {
    const group = root.querySelector(`[data-search-group="${key}"]`);
    if (!group) return;
    const items = res[key] || [];
    group.hidden = !items.length;
    const count = group.querySelector('[data-search-count]');
    if (count) count.textContent = items.length;
    const list = group.querySelector('[data-search-list]');
    list.textContent = '';
    const limit = key === 'articles' && opts.articlesLimit ? opts.articlesLimit : items.length;
    const frag = document.createDocumentFragment();
    items.forEach((it, i) => {
      const node = builders[key](it);
      if (!node) return;
      if (i >= limit) node.hidden = true;
      frag.append(node);
    });
    list.append(frag);
    if (key === 'products' && group.hasAttribute('data-slider')) {
      list.scrollLeft = 0;
      const s = createSlider(group);
      requestAnimationFrame(() => s && s.update());
    }
  });
}

// =====================================================
// Випадаючий пошук
// =====================================================
function initDropdown() {
  const pop = document.querySelector('[data-search-pop]');
  if (!pop) return;
  const header = document.querySelector('[data-header]') || document.querySelector('.header');
  const panel = pop.querySelector('[data-search-panel]');
  const results = pop.querySelector('[data-search-results]');
  const empty = pop.querySelector('[data-search-empty]');
  const more = pop.querySelector('[data-search-more]');
  const allLink = pop.querySelector('[data-search-all]');
  const status = pop.querySelector('[data-search-status]');
  const barForm = pop.querySelector('.search-pop__bar [data-search]');
  const headerForm = header ? header.querySelector('[data-search]') : null;
  const openBtns = document.querySelectorAll('[data-search-open]');
  const forms = [headerForm, barForm].filter(Boolean);

  let mode = null; // 'attached' (під полем хедера) | 'bar' (поле під хедером)
  let timer = 0;
  let lastQ = '';
  let activeInput = null;

  const setTop = () => {
    const top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    pop.style.setProperty('--search-top', `${top}px`);
  };

  forms.forEach((form) => {
    const input = form.querySelector('input[name="q"]');
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-controls', 'search-pop-panel');
    input.setAttribute('aria-expanded', 'false');
  });

  const items = () => [...results.querySelectorAll('[data-search-item]')].filter((el) => el.offsetParent !== null);

  function showPanel(on) {
    panel.hidden = !on;
    pop.classList.toggle('has-panel', on);
    forms.forEach((f) => f.querySelector('input').setAttribute('aria-expanded', String(on)));
    document.documentElement.classList.toggle('is-search-lock', on && mode === 'bar');
  }

  function open(nextMode) {
    mode = nextMode;
    setTop();
    pop.hidden = false;
    pop.classList.toggle('search-pop--bar', mode === 'bar');
    pop.classList.toggle('search-pop--attached', mode === 'attached');
    requestAnimationFrame(() => pop.classList.add('is-open'));
    openBtns.forEach((b) => { b.setAttribute('aria-expanded', 'true'); b.classList.add('is-active'); });
  }

  function close() {
    if (pop.hidden) return;
    clearTimeout(timer);
    pop.classList.remove('is-open');
    showPanel(false);
    pop.hidden = true;
    mode = null;
    openBtns.forEach((b) => { b.setAttribute('aria-expanded', 'false'); b.classList.remove('is-active'); });
  }

  function update(q) {
    lastQ = q;
    const query = q.trim();
    allLink.href = searchHref(query);
    if (query.length < MIN_CHARS) {
      showPanel(false);
      if (mode === 'attached') close();
      return;
    }
    if (!mode) open(activeInput && activeInput.closest('.search-pop') ? 'bar' : 'attached');
    const res = searchAll(query);
    const found = res.total > 0;
    results.hidden = !found;
    more.hidden = !found;
    empty.hidden = found;
    if (found) {
      renderGroups(results, res, query, { productTpl: 'product', articlesLimit: 4 });
      results.scrollTop = 0;
    }
    status.textContent = found ? `Знайдено ${res.total} ${plural(res.total, ['результат', 'результати', 'результатів'])}` : 'Нічого не знайдено';
    showPanel(true);
  }

  forms.forEach((form) => {
    const input = form.querySelector('input[name="q"]');
    input.addEventListener('input', () => {
      activeInput = input;
      // синхронізуємо обидва поля
      forms.forEach((f) => { const i = f.querySelector('input'); if (i !== input) i.value = input.value; });
      clearTimeout(timer);
      timer = setTimeout(() => update(input.value), DEBOUNCE);
    });
    input.addEventListener('focus', () => {
      activeInput = input;
      if (input.value.trim().length >= MIN_CHARS && (pop.hidden || panel.hidden)) {
        if (pop.hidden) open(form === barForm ? 'bar' : 'attached');
        update(input.value);
      }
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        const list = items();
        if (!panel.hidden && list.length) { e.preventDefault(); list[0].focus(); }
      } else if (e.key === 'Escape') {
        if (!pop.hidden) { e.preventDefault(); close(); }
        else input.blur();
      }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) { input.focus(); return; }
      window.location.href = searchHref(q);
    });
  });

  // Навігація стрілками по результатах
  panel.addEventListener('keydown', (e) => {
    const list = items();
    const i = list.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (i === -1) return;
      e.preventDefault();
      const next = e.key === 'ArrowDown' ? i + 1 : i - 1;
      if (next < 0) (activeInput || forms[0].querySelector('input')).focus();
      else list[Math.min(next, list.length - 1)].focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      const input = activeInput || forms[0].querySelector('input');
      close();
      input.focus();
    }
  });
  // Фокусований товар — прокрутити в зону видимості слайдера
  results.addEventListener('focusin', (e) => {
    const card = e.target.closest('.card-product');
    if (card) card.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });

  // Кнопка пошуку в хедері (≤1279px)
  openBtns.forEach((btn) => {
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'search-pop-panel');
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (!pop.hidden && mode === 'bar') { close(); return; }
      close();
      open('bar');
      const input = barForm.querySelector('input');
      activeInput = input;
      input.focus();
      input.select();
      if (input.value.trim().length >= MIN_CHARS) update(input.value);
    });
  });

  pop.querySelectorAll('[data-search-close]').forEach((el) => el.addEventListener('click', close));

  // Клік поза пошуком
  document.addEventListener('pointerdown', (e) => {
    if (pop.hidden) return;
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest('.search-pop__panel, .search-pop__bar, [data-search-open]')) return;
    if (headerForm && headerForm.contains(t)) return;
    close();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) close(); });

  // Позиція під хедером
  window.addEventListener('scroll', () => { if (!pop.hidden) setTop(); }, { passive: true });
  let lastWide = window.matchMedia('(min-width: 1280px)').matches;
  window.addEventListener('resize', () => {
    if (pop.hidden) return;
    setTop();
    const wide = window.matchMedia('(min-width: 1280px)').matches;
    if (wide !== lastWide) close();
    lastWide = wide;
  });
  // Інші меню хедера відкриваються — пошук закриваємо
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t instanceof Element && t.closest('[data-menu], [data-contact-open], [data-modal-open]')) close();
  });

  return { update: () => update(lastQ) };
}

// =====================================================
// Сторінка результатів search.html?q=…
// =====================================================
function initResultsPage() {
  const page = document.querySelector('[data-search-page]');
  if (!page) return;
  const q = (new URLSearchParams(window.location.search).get('q') || '').trim();
  const results = page.querySelector('[data-search-results]');
  const empty = page.querySelector('[data-search-empty]');
  const found = page.querySelector('[data-search-found]');
  const moreBtn = page.querySelector('[data-search-more-articles]');

  page.querySelectorAll('[data-search-query]').forEach((el) => { el.textContent = q; });
  document.querySelectorAll('[data-search] input[name="q"]').forEach((i) => { if (!i.closest('.kit-page, [data-kit]')) i.value = q; });
  if (q) document.title = `«${q}» — результати пошуку — RedMed`;

  const res = searchAll(q);
  found.textContent = `Знайдено ${res.total} ${plural(res.total, ['пропозиція', 'пропозиції', 'пропозицій'])}`;
  const has = res.total > 0;
  results.hidden = !has;
  empty.hidden = has;
  page.classList.toggle('is-empty', !has);
  if (!has) return;

  const mobile = window.matchMedia('(max-width: 767px)').matches;
  const limit = mobile ? 4 : 9;
  renderGroups(results, res, q, { productTpl: 'product-page', articlesLimit: limit });

  const list = results.querySelector('[data-search-group="articles"] [data-search-list]');
  const syncMore = () => {
    const rest = list.querySelectorAll('.search-article[hidden]').length;
    moreBtn.hidden = !rest;
    moreBtn.querySelector('.btn__label').textContent = `Показати ще ${rest} ${plural(rest, ['матеріал', 'матеріали', 'матеріалів'])}`;
  };
  syncMore();
  moreBtn.addEventListener('click', () => {
    const hidden = [...list.querySelectorAll('.search-article[hidden]')];
    hidden.forEach((el) => { el.hidden = false; });
    syncMore();
    const first = hidden[0] && hidden[0].querySelector('.search-article__more');
    if (first) first.focus({ preventScroll: true });
  });
}

export default function init() {
  initDropdown();
  initResultsPage();
}
