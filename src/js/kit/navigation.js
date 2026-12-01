// JS для групи navigation: таби, акордеони/FAQ, слайдер, пагінація-смужки, зміст (TOC).
// Усе ініціалізується через data-атрибути; повторний виклик init() безпечний.

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------------------------------------------------------
 * Tabs
 * <div data-tabs>
 *   <button data-tab="a">…</button> <button data-tab="b">…</button>
 *   <div data-tab-panel="a">…</div> <div data-tab-panel="b" hidden>…</div>
 * </div>
 * Подія: 'tabs:change' (detail: { id }) на корені.
 * ------------------------------------------------------------- */
export function initTabs(root = document) {
  root.querySelectorAll('[data-tabs]').forEach((tabs) => {
    if (tabs.dataset.tabsReady) return;
    tabs.dataset.tabsReady = '1';
    const own = (sel) => [...tabs.querySelectorAll(sel)].filter((el) => el.closest('[data-tabs]') === tabs);
    const triggers = own('[data-tab]');
    const panels = own('[data-tab-panel]');

    const activate = (id, focus = false) => {
      triggers.forEach((t) => {
        const on = t.dataset.tab === id;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      panels.forEach((p) => { p.hidden = p.dataset.tabPanel !== id; });
      tabs.dispatchEvent(new CustomEvent('tabs:change', { detail: { id } }));
    };

    triggers.forEach((t, i) => {
      t.addEventListener('click', () => activate(t.dataset.tab));
      t.addEventListener('keydown', (e) => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        const enabled = triggers.filter((x) => !x.disabled);
        let idx = enabled.indexOf(t);
        if (e.key === 'ArrowRight') idx = (idx + 1) % enabled.length;
        if (e.key === 'ArrowLeft') idx = (idx - 1 + enabled.length) % enabled.length;
        if (e.key === 'Home') idx = 0;
        if (e.key === 'End') idx = enabled.length - 1;
        activate(enabled[idx].dataset.tab, true);
      });
      if (i === 0 && !triggers.some((x) => x.classList.contains('is-active'))) t.classList.add('is-active');
    });
    const current = triggers.find((t) => t.classList.contains('is-active'));
    if (current) activate(current.dataset.tab);
  });
}

/* ---------------------------------------------------------------
 * Accordion / FAQ
 * <div data-accordion [data-accordion-single]>
 *   <div data-accordion-item [class="is-open"]>
 *     <button data-accordion-trigger>…</button>
 *     <div class="accordion__panel" data-accordion-panel [hidden]>…</div>
 *   </div>
 * </div>
 * Окремий [data-accordion-item] без [data-accordion] теж працює.
 * Клас .is-open ставиться на item і на trigger.
 * ------------------------------------------------------------- */
export function setAccordionItem(item, open, animate = true) {
  const trigger = item.querySelector('[data-accordion-trigger]');
  const panel = item.querySelector('[data-accordion-panel]');
  if (!panel) return;
  item.classList.toggle('is-open', open);
  if (trigger) {
    trigger.classList.toggle('is-open', open);
    trigger.setAttribute('aria-expanded', String(open));
  }
  const done = () => {
    panel.style.height = '';
    if (!open) panel.hidden = true;
    panel.removeEventListener('transitionend', done);
  };
  if (!animate || reduceMotion()) { panel.hidden = !open; panel.style.height = ''; return; }
  if (open) {
    panel.hidden = false;
    const h = panel.scrollHeight;
    panel.style.height = '0px';
    panel.offsetHeight; // reflow
    panel.style.height = `${h}px`;
  } else {
    panel.style.height = `${panel.scrollHeight}px`;
    panel.offsetHeight;
    panel.style.height = '0px';
  }
  panel.addEventListener('transitionend', done);
  clearTimeout(panel._accT);
  panel._accT = setTimeout(done, 400); // страховка, якщо transitionend не прийде
}

export function initAccordions(root = document) {
  root.querySelectorAll('[data-accordion-item]').forEach((item) => {
    if (item.dataset.accReady) return;
    const trigger = item.querySelector('[data-accordion-trigger]');
    if (!trigger) return;
    item.dataset.accReady = '1';
    const panel = item.querySelector('[data-accordion-panel]');
    if (panel && trigger && !trigger.getAttribute('aria-controls')) {
      panel.id = panel.id || `acc-${Math.random().toString(36).slice(2, 8)}`;
      trigger.setAttribute('aria-controls', panel.id);
    }
    trigger.addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      const group = item.closest('[data-accordion]');
      if (open && group && group.hasAttribute('data-accordion-single')) {
        group.querySelectorAll('[data-accordion-item].is-open').forEach((other) => {
          if (other !== item && other.closest('[data-accordion]') === group) setAccordionItem(other, false);
        });
      }
      setAccordionItem(item, open);
    });
  });
}

/* ---------------------------------------------------------------
 * Пагінація-смужки (dots) — синхронізація з будь-яким слайдером
 * renderDots(container, count, onSelect) → створює .slider-pag__item
 * syncDots(container, index) → підсвічує активну
 * ------------------------------------------------------------- */
export function renderDots(container, count, onSelect) {
  if (!container) return;
  container.classList.add('slider-pag');
  container.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'slider-pag__item';
    b.setAttribute('aria-label', `Слайд ${i + 1}`);
    if (onSelect) b.addEventListener('click', () => onSelect(i));
    container.appendChild(b);
  }
  container.hidden = count < 2;
}

export function syncDots(container, index) {
  if (!container) return;
  [...container.children].forEach((d, i) => {
    const on = i === index;
    d.classList.toggle('is-active', on);
    d.setAttribute('aria-current', on ? 'true' : 'false');
  });
}

/* ---------------------------------------------------------------
 * Slider (scroll-snap; свайп на мобільному — нативний скрол)
 * <div class="slider" data-slider [data-slider-loop]>
 *   <div class="slider__track" data-slider-track> <div class="slider__slide">…</div> … </div>
 *   <button data-slider-prev> <button data-slider-next>   (будь-де всередині кореня)
 *   <div data-slider-dots></div>                           (смужки генеруються)
 * </div>
 * API: el.slider.goTo(i) / next() / prev(); подія 'slider:change' (detail: { index, count })
 * Кількість на екрані задається CSS-змінною --slider-per-view.
 * ------------------------------------------------------------- */
export function createSlider(el) {
  if (el.slider) return el.slider;
  const track = el.querySelector('[data-slider-track]');
  if (!track) return null;
  const prevBtns = el.querySelectorAll('[data-slider-prev]');
  const nextBtns = el.querySelectorAll('[data-slider-next]');
  const dots = el.querySelector('[data-slider-dots]');
  const loop = el.hasAttribute('data-slider-loop');
  const slides = () => [...track.children];
  let index = 0;
  let pages = 1;

  const perView = () => {
    const s = slides();
    if (!s.length) return 1;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return Math.max(1, Math.floor((track.clientWidth + gap + 1) / (s[0].offsetWidth + gap)));
  };
  const maxIndex = () => Math.max(0, slides().length - perView());

  const update = () => {
    const max = maxIndex();
    const atEnd = Math.ceil(track.scrollLeft + track.clientWidth) >= track.scrollWidth - 2;
    // Індекс — найближчий до лівого краю слайд
    const s = slides();
    let best = 0; let dist = Infinity;
    s.forEach((sl, i) => {
      const d = Math.abs(sl.offsetLeft - track.offsetLeft - track.scrollLeft);
      if (d < dist) { dist = d; best = i; }
    });
    index = atEnd ? max : Math.min(best, max);
    prevBtns.forEach((b) => { b.disabled = !loop && index <= 0; b.classList.toggle('is-disabled', b.disabled); });
    nextBtns.forEach((b) => { b.disabled = !loop && (index >= max || atEnd); b.classList.toggle('is-disabled', b.disabled); });
    syncDots(dots, index);
    el.dispatchEvent(new CustomEvent('slider:change', { detail: { index, count: pages } }));
  };

  const goTo = (i) => {
    const max = maxIndex();
    if (loop) i = i > max ? 0 : i < 0 ? max : i;
    i = Math.max(0, Math.min(i, max));
    const target = slides()[i];
    if (!target) return;
    track.scrollTo({ left: target.offsetLeft - track.offsetLeft, behavior: reduceMotion() ? 'auto' : 'smooth' });
  };

  const build = () => {
    pages = maxIndex() + 1;
    if (dots) renderDots(dots, pages, goTo);
    const hide = pages < 2;
    [...prevBtns, ...nextBtns].forEach((b) => { b.hidden = hide; });
    update();
  };

  prevBtns.forEach((b) => b.addEventListener('click', () => goTo(index - 1)));
  nextBtns.forEach((b) => b.addEventListener('click', () => goTo(index + 1)));
  let raf = 0;
  track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index - 1); }
  });
  if ('ResizeObserver' in window) new ResizeObserver(() => build()).observe(track);
  else window.addEventListener('resize', build);
  build();

  el.slider = { goTo, next: () => goTo(index + 1), prev: () => goTo(index - 1), get index() { return index; }, update: build };
  return el.slider;
}

export function initSliders(root = document) {
  root.querySelectorAll('[data-slider]').forEach(createSlider);
}

/* ---------------------------------------------------------------
 * TOC — підсвітка активного розділу під час скролу
 * <nav data-toc [data-toc-offset="120"]> <a href="#s1" class="toc-item">…</a> … </nav>
 * Посилання з активним розділом отримує .is-active; текст поточного розділу
 * пишеться в [data-toc-current] всередині кореня (мобільна панель).
 * Клік по посиланню в [data-accordion-item] закриває випадаючий зміст.
 * ------------------------------------------------------------- */
export function initToc(root = document) {
  root.querySelectorAll('[data-toc]').forEach((toc) => {
    if (toc.dataset.tocReady) return;
    toc.dataset.tocReady = '1';
    const links = [...toc.querySelectorAll('a[href^="#"]')].filter((a) => a.getAttribute('href').length > 1);
    const map = new Map();
    links.forEach((a) => {
      const target = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
      if (target) map.set(target, a);
    });
    if (!map.size) return;
    const label = toc.querySelector('[data-toc-current]');
    const offset = parseInt(toc.dataset.tocOffset || '120', 10);

    const setActive = (a) => {
      links.forEach((l) => l.classList.toggle('is-active', l === a));
      if (label && a) label.textContent = a.textContent.trim();
    };
    const sections = [...map.keys()];
    const onScroll = () => {
      let current = sections[0];
      sections.forEach((s) => { if (s.getBoundingClientRect().top - offset <= 1) current = s; });
      setActive(map.get(current));
    };
    let raf = 0;
    window.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(onScroll); }, { passive: true });
    links.forEach((a) => a.addEventListener('click', () => {
      setActive(a);
      const item = a.closest('[data-accordion-item]');
      if (item && item.querySelector('.toc-dropdown')) setAccordionItem(item, false);
    }));
    onScroll();
  });
}

/* Select / Small — підпис значення */
function initSelectSmall(root = document) {
  root.querySelectorAll('.pagination-size__select select').forEach((sel) => {
    if (sel.dataset.ready) return;
    sel.dataset.ready = '1';
    const out = sel.parentElement.querySelector('[data-select-value]');
    sel.addEventListener('change', () => { if (out) out.textContent = sel.value; });
  });
}

export default function init(root = document) {
  initTabs(root);
  initAccordions(root);
  initSliders(root);
  initToc(root);
  initSelectSmall(root);
}
