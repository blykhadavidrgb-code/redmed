// JS сторінки «Картка товару» (src/partials/p-product/page-product.html).
// Галерея (вибір фото, стрілки; повноекранний перегляд — product2 через [data-gallery-open]/[data-video-open]),
// «Показати більше/менше», «Додати в запит» → подія cart:add (сховище — cart.js),
// фіксований компактний хедер (desktop) і закріплена панель покупки (mobile), копіювання посилання.

function initGallery(root) {
  const gallery = root.querySelector('[data-product-gallery]');
  if (!gallery) return;
  const main = gallery.querySelector('[data-gallery-main]');
  const mainBtn = main && main.closest('[data-gallery-open]');
  const thumbs = [...gallery.querySelectorAll('[data-gallery-src]')];
  if (!main || !thumbs.length) return;
  let index = 0;

  const show = (i) => {
    index = (i + thumbs.length) % thumbs.length;
    const src = thumbs[index].dataset.gallerySrc;
    thumbs.forEach((t, k) => {
      t.classList.toggle('is-active', k === index);
      t.setAttribute('aria-current', k === index ? 'true' : 'false');
    });
    if (mainBtn) mainBtn.dataset.galleryOpen = String(index);
    if (main.getAttribute('src') === src) return;
    main.classList.add('is-fading');
    setTimeout(() => {
      main.src = src;
      main.alt = `Центрифуга SIGMA 8KBS — фото ${index + 1}`;
      main.classList.remove('is-fading');
    }, 150);
  };

  thumbs.forEach((t, k) => {
    // наведення — швидкий перегляд у головному слоті; клік відкриває перегляд (product2)
    t.addEventListener('mouseenter', () => show(k));
    t.addEventListener('focus', () => show(k));
  });
  gallery.querySelector('[data-gallery-prev]')?.addEventListener('click', () => show(index - 1));
  gallery.querySelector('[data-gallery-next]')?.addEventListener('click', () => show(index + 1));

  // Свайп по головному фото (мобайл)
  let x0 = null;
  const stage = gallery.querySelector('.product-gallery__stage');
  stage.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
  });
}

function initCollapse(root) {
  root.querySelectorAll('[data-collapse]').forEach((box) => {
    const btn = box.querySelector('[data-collapse-toggle]');
    if (!btn) return;
    const label = btn.querySelector('[data-collapse-label]');
    btn.addEventListener('click', () => {
      const open = !box.classList.contains('is-expanded');
      box.classList.toggle('is-expanded', open);
      btn.setAttribute('aria-expanded', String(open));
      if (label) label.textContent = open ? btn.dataset.labelLess : btn.dataset.labelMore;
      if (!open) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  });
}

function productDetail(root) {
  const ds = root.dataset;
  const options = [...root.querySelectorAll('[data-product-info] [data-option-group]')].map((g) => ({
    name: g.dataset.optionName,
    value: (g.querySelector('[data-option].is-active') || g.querySelector('[data-option]')).textContent.trim(),
    values: [...g.querySelectorAll('[data-option]')].map((o) => o.textContent.trim()),
  }));
  const qtyEl = root.querySelector('[data-product-qty] [data-qty-value]');
  const img = root.querySelector('[data-gallery-main]');
  return {
    id: ds.productId,
    title: ds.productTitle,
    img: img ? img.currentSrc || img.src : ds.productImg,
    href: ds.productHref,
    price: ds.productPrice ? Number(ds.productPrice) : undefined,
    qty: qtyEl ? parseInt(qtyEl.textContent, 10) || 1 : 1,
    options,
  };
}

function initAdd(root) {
  root.addEventListener('click', (e) => {
    const btn = e.target instanceof Element && e.target.closest('[data-product-add]');
    if (!btn) return;
    e.preventDefault();
    document.dispatchEvent(new CustomEvent('cart:add', { detail: productDetail(root) }));
    root.querySelectorAll('[data-product-add]').forEach((b) => b.classList.add('is-added'));
    root.querySelectorAll('[data-product-add-label]').forEach((l) => {
      if (!l.dataset.labelDefault) l.dataset.labelDefault = l.textContent;
      l.textContent = 'Додано в запит';
      clearTimeout(l._t);
      l._t = setTimeout(() => { l.textContent = l.dataset.labelDefault; }, 2000);
    });
  });
}

function initShare(root) {
  const btn = root.querySelector('[data-product-share]');
  const tip = root.querySelector('[data-share-tip]');
  if (!btn || !tip) return;
  btn.addEventListener('click', () => {
    if (navigator.share) return; // нативне меню (cards.js)
    tip.textContent = 'Посилання скопійовано';
    const wrap = tip.parentElement;
    wrap.classList.add('is-open');
    clearTimeout(tip._t);
    tip._t = setTimeout(() => { wrap.classList.remove('is-open'); tip.textContent = 'Поділитися'; }, 1800);
  });
}

function setHidden(el, hidden) {
  el.classList.toggle('is-visible', !hidden);
  el.setAttribute('aria-hidden', String(hidden));
  el.querySelectorAll('button').forEach((b) => { b.tabIndex = hidden ? -1 : 0; });
}

function initSticky(root) {
  const sticky = root.querySelector('[data-product-sticky]');
  const panel = root.querySelector('[data-product-buy-panel]');
  const tabs = root.querySelector('[data-product-tabs]');
  const info = root.querySelector('[data-product-info]');
  const mainAdd = info && info.querySelector('[data-product-add]');
  const hero = root.querySelector('.product-hero');

  // синхронізація табів компактного хедера з основними
  if (sticky && tabs) {
    const sTabs = [...sticky.querySelectorAll('[data-sticky-tab]')];
    const sync = (id) => sTabs.forEach((t) => t.classList.toggle('is-active', t.dataset.stickyTab === id));
    tabs.addEventListener('tabs:change', (e) => sync(e.detail.id));
    sync((tabs.querySelector('[data-tab].is-active') || {}).dataset?.tab);
    sTabs.forEach((t) => t.addEventListener('click', () => {
      tabs.querySelector(`[data-tab="${t.dataset.stickyTab}"]`)?.click();
      const top = tabs.getBoundingClientRect().top + window.scrollY - (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h'), 10) || 93);
      window.scrollTo({ top, behavior: 'smooth' });
    }));
  }

  const onScroll = () => {
    if (sticky && info) {
      // показуємо, коли інфокартка повністю пішла за верхній край
      const desktop = window.matchMedia('(min-width: 768px)').matches;
      const r = info.getBoundingClientRect();
      const heroBottom = hero ? hero.getBoundingClientRect().bottom : 0;
      setHidden(sticky, !(desktop && (r.bottom < 100 || heroBottom < 200)));
    }
    if (panel && mainAdd) {
      const r = mainAdd.getBoundingClientRect();
      const mobile = window.matchMedia('(max-width: 767px)').matches;
      setHidden(panel, !(mobile && r.bottom < 0));
    }
  };
  let raf = 0;
  const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(onScroll); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  onScroll();
}

function initTabsFade(root) {
  const list = root.querySelector('.product-tabs__list');
  if (!list) return;
  const upd = () => list.classList.toggle('is-end', list.scrollLeft + list.clientWidth >= list.scrollWidth - 2);
  list.addEventListener('scroll', upd, { passive: true });
  window.addEventListener('resize', upd);
  // активний таб — у видиму зону
  list.addEventListener('click', (e) => {
    const t = e.target instanceof Element && e.target.closest('[data-tab]');
    if (t) t.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  });
  upd();
}

export default function init() {
  const root = document.querySelector('[data-product-page]');
  if (!root || root.dataset.productReady) return;
  root.dataset.productReady = '1';
  initGallery(root);
  initCollapse(root);
  initAdd(root);
  initShare(root);
  initSticky(root);
  initTabsFade(root);
}
