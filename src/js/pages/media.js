// JS: media.html (таби + пошук + «Показати ще») і article.html (зміст, поширення, підписка).
// Виконується на всіх сторінках — перевіряємо наявність елементів.
import { openModal } from '../kit/modals.js';
import { setAccordionItem } from '../kit/navigation.js';

const TABS = ['all', 'news', 'articles', 'donor', 'specialist'];
const norm = (s) => s.toLowerCase().replace(/[’'`ʼ]/g, "'").replace(/\s+/g, ' ').trim();

/* ---------------- Медіа: таби + ?tab= ---------------- */
function initMedia() {
  const root = document.querySelector('[data-media]');
  if (!root) return;
  const tabs = [...root.querySelectorAll('[data-media-tab]')];
  const panels = [...root.querySelectorAll('[data-media-panel]')];
  const empty = root.querySelector('[data-media-empty]');
  const emptyQuery = root.querySelector('[data-media-empty-query]');
  const form = root.querySelector('[data-media-search]');
  const input = root.querySelector('[data-media-search-input]');
  let current = 'all';
  let query = '';

  const updateUrl = () => {
    const url = new URL(window.location.href);
    if (current === 'all') url.searchParams.delete('tab'); else url.searchParams.set('tab', current);
    if (query) url.searchParams.set('q', query); else url.searchParams.delete('q');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  };

  // Пошук: фільтрує картки активної панелі; порожній результат — блок «нічого не знайдено»
  const applySearch = () => {
    const panel = panels.find((p) => p.dataset.mediaPanel === current);
    const q = norm(query);
    let found = 0;
    panel.querySelectorAll('[data-media-group]').forEach((group) => {
      const items = [...group.querySelectorAll('.card-article')];
      let groupFound = 0;
      items.forEach((card) => {
        const cell = card.parentElement;
        const match = !q || norm(card.textContent).includes(q);
        cell.classList.toggle('is-filtered', !match);
        cell.hidden = !match;
        if (match) groupFound += 1;
      });
      found += groupFound;
      // Блок без збігів ховаємо; список «ще» під час пошуку показуємо повністю
      if (group.hasAttribute('data-media-more-list')) {
        group.hidden = q ? groupFound === 0 : !group.classList.contains('is-shown');
      } else {
        group.hidden = q ? groupFound === 0 : false;
      }
    });
    panel.querySelectorAll('[data-media-aux]').forEach((el) => {
      el.hidden = Boolean(q) || (el.classList.contains('media-more') && el.classList.contains('is-done'));
    });
    const none = Boolean(q) && found === 0;
    panel.hidden = none;
    if (empty) {
      empty.hidden = !none;
      if (emptyQuery) emptyQuery.textContent = query;
    }
  };

  const activate = (id, { focus = false, scroll = false } = {}) => {
    if (!TABS.includes(id)) id = 'all';
    current = id;
    tabs.forEach((t) => {
      const on = t.dataset.mediaTab === id;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    panels.forEach((p) => { p.hidden = p.dataset.mediaPanel !== id; });
    applySearch();
    updateUrl();
    // Слайдери в щойно показаній панелі перераховують розміри
    root.querySelectorAll('[data-slider]').forEach((s) => s.slider && s.slider.update());
    if (scroll) root.querySelector('.media-intro').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => activate(t.dataset.mediaTab));
    t.addEventListener('keydown', (e) => {
      const map = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in map)) return;
      e.preventDefault();
      const next = tabs[(map[e.key] + tabs.length) % tabs.length];
      activate(next.dataset.mediaTab, { focus: true });
    });
  });

  // «Переглянути всі» → перемикає таб без перезавантаження
  root.addEventListener('click', (e) => {
    const link = e.target.closest('[data-media-goto]');
    if (!link) return;
    e.preventDefault();
    activate(link.dataset.mediaGoto, { scroll: true });
  });

  // «Показати ще»
  root.querySelectorAll('[data-media-more]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const panel = btn.closest('[data-media-panel]');
      const list = panel.querySelector('[data-media-more-list]:not(.is-shown)');
      if (!list) return;
      list.classList.add('is-shown');
      list.hidden = false;
      const first = list.querySelector('a');
      if (!panel.querySelector('[data-media-more-list]:not(.is-shown)')) {
        const wrap = btn.closest('.media-more');
        wrap.classList.add('is-done');
        wrap.hidden = true;
      }
      if (first) first.focus({ preventScroll: true });
    });
  });

  // Пошук
  if (form && input) {
    let timer = 0;
    const run = () => { query = input.value.trim(); applySearch(); updateUrl(); };
    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 200); });
    form.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(timer); run(); });
    root.querySelectorAll('[data-media-reset]').forEach((b) => b.addEventListener('click', () => {
      input.value = '';
      run();
      input.focus();
    }));
  }

  const params = new URLSearchParams(window.location.search);
  if (input && params.get('q')) { input.value = params.get('q'); query = input.value.trim(); }
  activate(params.get('tab') || 'all');
}

/* ---------------- Стаття ---------------- */
function showToast(btn, text) {
  const old = btn.querySelector('.article-share__toast');
  if (old) old.remove();
  const tip = document.createElement('span');
  tip.className = 'article-share__toast';
  tip.setAttribute('role', 'status');
  tip.textContent = text;
  btn.appendChild(tip);
  setTimeout(() => tip.remove(), 1800);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

function initShare() {
  const buttons = document.querySelectorAll('[data-share]');
  if (!buttons.length) return;
  const url = window.location.href.split('#')[0];
  const title = document.title;
  const enc = encodeURIComponent;
  const links = {
    viber: `viber://forward?text=${enc(`${title} ${url}`)}`,
    telegram: `https://t.me/share/url?url=${enc(url)}&text=${enc(title)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`,
  };
  buttons.forEach((btn) => {
    const type = btn.dataset.share;
    if (links[type]) btn.setAttribute('href', links[type]);
    if (type === 'copy') {
      btn.addEventListener('click', async () => {
        const ok = await copyText(url);
        showToast(btn, ok ? 'Посилання скопійовано' : 'Не вдалося скопіювати');
      });
    }
  });
}

function initMobileToc() {
  document.querySelectorAll('.article-toc-m').forEach((nav) => {
    const item = nav.querySelector('[data-accordion-item]');
    nav.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', () => {
      if (item && item.classList.contains('is-open')) setAccordionItem(item, false);
    }));
  });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function initSubscribe() {
  document.querySelectorAll('[data-subscribe] form').forEach((form) => {
    if (form.dataset.subscribeReady) return;
    form.dataset.subscribeReady = '1';
    form.noValidate = true;
    const input = form.querySelector('input[type="email"]');
    if (!input) return;
    const error = document.createElement('p');
    error.className = 'article-subscribe__error';
    error.id = `${input.id || 'subscribe-email'}-error`;
    error.hidden = true;
    form.appendChild(error);
    input.setAttribute('aria-describedby', error.id);

    const setError = (msg) => {
      input.classList.toggle('is-error', Boolean(msg));
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      error.textContent = msg || '';
      error.hidden = !msg;
    };
    input.addEventListener('input', () => { if (input.classList.contains('is-error')) setError(''); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = input.value.trim();
      if (!value) { setError('Введіть email'); input.focus(); return; }
      if (!EMAIL_RE.test(value)) { setError('Перевірте формат email, напр. name@mail.com'); input.focus(); return; }
      setError('');
      document.querySelectorAll('[data-subscribe-email]').forEach((el) => { el.textContent = value; });
      form.reset();
      openModal('subscribe-success');
    });
  });
}

export default function init() {
  initMedia();
  initShare();
  initMobileToc();
  initSubscribe();
}
