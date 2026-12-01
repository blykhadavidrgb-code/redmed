// =====================================================
// Кошик запиту («cart») і Вибране («favorites») — сховище + глобальні модалки.
// Розмітка модалок: src/partials/global/cart-*.html, fav-modal.html · стилі: src/styles/pages/_cart.scss
//
// ---------- API для інших сторінок ----------
// 1) Події на document:
//      document.dispatchEvent(new CustomEvent('cart:add', { detail: {
//        id, title, img, href,            // обов'язково id + title
//        qty?,                            // кількість (деф. 1); якщо такий рядок вже є — додається
//        price?,                          // число в ₴ (необов'язково) — показується в кошику
//        options?,                        // [{ name: 'Модель', value: '8KBS', values: ['6-16КS', '8KBS'] }]
//                                         //  або { 'Модель': '8KBS', 'Контейнери': 'Потрійні/четверні' }
//      } }));
//      'cart:remove'      detail { id }                       — прибрати всі рядки товару
//      'favorites:toggle' detail { id, title, img, href, on? } — додати/прибрати з вибраного (on: true|false — примусово)
//      'cart:open' / 'favorites:open'                         — відкрити модалку
//    Сховище саме диспатчить 'cart:change' {detail:{items}} і 'favorites:change' {detail:{items}}.
//
// 2) Кнопки на картках (обробляються автоматично, стани синхронізуються по всій сторінці):
//      кошик:   .btn-add-request · [data-add-to-cart] · [data-add-request] · [data-request-toggle]
//               → клас .is-added (для .btn-add-request) або .is-active, aria-pressed;
//                 підпис [data-request-label] змінюється за data-label-on / data-label-off
//      вибране: .btn-fav · [data-fav-toggle] → клас .is-active, aria-pressed
//    Дані товару беруться з найближчого предка (або самої кнопки) з атрибутами:
//      data-product-id      унікальний id (якщо немає — генерується з назви)
//      data-product-title   назва
//      data-product-img     URL зображення
//      data-product-href    посилання на товар (деф. ./product.html)
//      data-product-price   ціна числом (необов'язково)
//      data-product-options JSON опцій у форматі вище (необов'язково)
//    Якщо атрибутів немає, але кнопка всередині [data-product-card] (кіт card-product) —
//    назва/картинка/посилання беруться з розмітки картки.
//
// 3) Лічильники: [data-cart-count] (к-сть різних товарів у кошику), [data-fav-count] — ховаються при 0.
//    Відкриття модалок: data-modal-open="cart" | "favorites" (іконки хедера й нижньої навігації
//    отримують цей атрибут автоматично).
//
// Форма кошика — form[data-request-form] (валідація/відправка — popup.js); після 'request:sent'
// з цієї форми кошик очищується.
// =====================================================
import { openModal } from '../kit/modals.js';
import { initTabs } from '../kit/navigation.js';

const KEY_CART = 'redmed:cart';
const KEY_FAV = 'redmed:favorites';
const KEY_SEEDED = 'redmed:seeded';

const IMG_SIGMA = new URL('../../assets/img/cart/centrifuge-sigma-8kbs.webp', import.meta.url).href;
const IMG_SIGMA_616 = new URL('../../assets/img/products/centrifuge-sigma-6-16ks.png', import.meta.url).href;
const IMG_ROTOR = new URL('../../assets/img/products/rotor-11805.png', import.meta.url).href;
const IMG_THERMOBAG = new URL('../../assets/img/products/thermobag-10l.png', import.meta.url).href;
const IMG_CE = new URL('../../assets/img/cards/ce-mark.png', import.meta.url).href;
const IMG_FLAG_DE = new URL('../../assets/icons/flag-de.svg', import.meta.url).href;

// ---------- Демо-дані (макет) ----------
const SIGMA_DETAILS = {
  marks: true,
  risk: 'IIa',
  country: 'Німеччина',
  flag: IMG_FLAG_DE,
  info: 'Підлогова рефрижераторна центрифуга SIGMA 8KBS призначена для професійного розділення цільної донорської крові на компоненти в банках крові, центрах служби крові та трансфузіологічних лабораторіях.',
  description:
    'Центрифуга SIGMA 8KBS забезпечує стабільне охолодження ротора, точне дотримання програм центрифугування та безпечну роботу з контейнерами з кров’ю. Інтуїтивне сенсорне керування, пам’ять програм і система контролю дисбалансу спрощують щоденну роботу персоналу.',
  specs: [
    ['Master UDI-DI:', '04260734390020'],
    ['Basic UDI-DI:', '426073439MD01001KSOHH'],
    ['Код GMDN:', '№ 15116 Центрифуга для банку крові відповідно НК 024:2023 «Класифікатор медичних виробів»'],
    ['Код EMDN:', 'Код EMDN № W02069005 — «Центрифуги з охолодженням» — європейська номенклатура медичних виробів, застосована відповідно до Національного класифікатора НК 031:2024 «Класифікатор медичних виробів» для цілей реєстрації та обігу обладнання на території України.'],
    ['Уповноважений представник в Україні:', 'ТОВ «РМ Документ»'],
    ['Офіційний дистриб’ютор на території України:', 'ТОВ «РЕДМЕД»'],
    ['Виробник:', 'Sigma Laborzentrifugen GmbH'],
    ['Реєстраційний номер у системі EUDAMED (SRN):', 'DE-MF-000009414'],
    ['Група товарів:', 'YC-55L'],
    ['Торгова назва:', 'Центрифуга для банків крові SIGMA 8KВS на 6 стаканів для 12-ти потрійних/четверних контейнерів з кров’ю'],
    ['Строк постачання:', '8 днів'],
    ['Стандарти України:', 'ДСТУ EN 61010-1, ДСТУ EN 61010-2-020, ДСТУ EN ISO 13485'],
    ['Міжнародні стандарти:', 'IEC 61010-1, IEC 61010-2-020, EN ISO 13485'],
  ],
  characteristics: [
    ['Кількість стаканів:', '6'],
    ['Максимальна швидкість:', '4 700 об/хв'],
    ['Діапазон температур:', 'від −20 до +40 °C'],
    ['Корисний об’єм:', '6 × 2 000 мл'],
    ['Живлення:', '230 В, 50 Гц'],
  ],
};

const MODEL_VALUES = ['6-16КS', '8KBS'];
const CONTAINER_VALUES = ['Потрійні/четверні', 'Подвійні/Потрійні'];

const SEED_CART = [
  {
    id: 'sigma-8kbs-quad',
    title: 'Центрифуга для банків крові SIGMA 8KВS на 6 стаканів для 12-ти потрійних/четверних контейнерів з кров’ю',
    img: IMG_SIGMA,
    href: './product.html',
    qty: 1,
    options: [
      { name: 'Модель', value: '8KBS', values: MODEL_VALUES },
      { name: 'Контейнери', value: 'Потрійні/четверні', values: CONTAINER_VALUES },
    ],
    details: SIGMA_DETAILS,
  },
  {
    id: 'sigma-8kbs-triple',
    title: 'Центрифуга для банків крові SIGMA 8KВS на 6 стаканів для 12-ти потрійних контейнерів',
    img: IMG_SIGMA,
    href: './product.html',
    qty: 1,
    price: 3100000,
    options: [
      { name: 'Модель', value: '8KBS', values: MODEL_VALUES },
      { name: 'Контейнери', value: 'Потрійні/четверні', values: CONTAINER_VALUES },
    ],
    details: SIGMA_DETAILS,
  },
  {
    id: 'sigma-8kbs-triple',
    title: 'Центрифуга для банків крові SIGMA 8KВS на 6 стаканів для 12-ти потрійних контейнерів',
    img: IMG_SIGMA,
    href: './product.html',
    qty: 2,
    options: [
      { name: 'Модель', value: '8KBS', values: MODEL_VALUES },
      { name: 'Контейнери', value: 'Подвійні/Потрійні', values: CONTAINER_VALUES },
    ],
    details: SIGMA_DETAILS,
  },
];

const SEED_FAV = [
  { id: 'temp-monitoring-wifi', title: 'Система дистанційного моніторингу температури (Wi-Fi датчик)', img: IMG_SIGMA, href: './product.html' },
  { id: 'fridge-hyc-68', title: 'Холодильник медичний HYC-68', img: IMG_SIGMA, href: './product.html' },
  { id: 'centrifuge-td4', title: 'Центрифуга лабораторна TD4', img: IMG_SIGMA, href: './product.html' },
  { id: 'sterilizer-vk-75', title: 'Стерилізатор паровий ВК-75', img: IMG_SIGMA, href: './product.html' },
  { id: 'sigma-6-16ks', title: 'Центрифуга SIGMA 6-16KS для банків крові', img: IMG_SIGMA_616, href: './product.html' },
  { id: 'rotor-11805', title: 'Поворотно-відкидний ротор (90 º) 11805 з аеродинамічним щитом', img: IMG_ROTOR, href: './product.html' },
];
// Термосумку лишаємо як приклад для каталогу/тестів
void IMG_THERMOBAG;

// ---------- Сховище (localStorage → пам'ять) ----------
const memory = {};
function read(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw != null) return JSON.parse(raw);
  } catch (e) { /* storage недоступний */ }
  return key in memory ? memory[key] : null;
}
function write(key, value) {
  memory[key] = value;
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* лишається в пам'яті */ }
}

const state = { cart: [], fav: [] };

// ---------- Утиліти ----------
const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const slug = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9а-щьюяґєії]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || `item-${Date.now()}`;

function plural(n, one, few, many) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}
const goodsLabel = (n) => `${n} ${plural(n, 'товар', 'товари', 'товарів')}`;
const money = (n) => `${Math.round(n).toLocaleString('uk-UA').replace(/\s/g, '\u00a0')}\u00a0₴`;

function normalizeOptions(options) {
  if (!options) return [];
  if (Array.isArray(options)) {
    return options
      .filter((o) => o && (o.name || o.label))
      .map((o) => {
        const values = Array.isArray(o.values) && o.values.length ? o.values.map(String) : o.value != null ? [String(o.value)] : [];
        return { name: String(o.name || o.label), value: o.value != null ? String(o.value) : values[0] || '', values };
      });
  }
  if (typeof options === 'object') {
    return Object.entries(options).map(([name, value]) => ({ name, value: String(value), values: [String(value)] }));
  }
  return [];
}

const lineKey = (item) => `${item.id}|${(item.options || []).map((o) => o.value).join('|')}`;

function normalizeItem(d) {
  if (!d || (!d.id && !d.title)) return null;
  const qty = Math.max(1, parseInt(d.qty, 10) || 1);
  const price = d.price != null && d.price !== '' && !Number.isNaN(Number(d.price)) ? Number(d.price) : null;
  return {
    id: String(d.id || slug(d.title)),
    title: String(d.title || ''),
    img: d.img ? String(d.img) : '',
    href: d.href ? String(d.href) : './product.html',
    qty,
    price,
    options: normalizeOptions(d.options),
    details: d.details && typeof d.details === 'object' ? d.details : null,
  };
}

// ---------- Мутації ----------
function saveCart() {
  write(KEY_CART, state.cart);
  document.dispatchEvent(new CustomEvent('cart:change', { detail: { items: state.cart.slice() } }));
  update();
}
function saveFav() {
  write(KEY_FAV, state.fav);
  document.dispatchEvent(new CustomEvent('favorites:change', { detail: { items: state.fav.slice() } }));
  update();
}

function addToCart(detail) {
  const item = normalizeItem(detail);
  if (!item) return;
  const key = lineKey(item);
  const existing = state.cart.find((i) => lineKey(i) === key);
  if (existing) existing.qty += item.qty;
  else state.cart.push(item);
  saveCart();
}
function removeFromCart(id) {
  state.cart = state.cart.filter((i) => i.id !== String(id));
  saveCart();
}
const inCart = (id) => state.cart.some((i) => i.id === String(id));
const cartProducts = () => new Set(state.cart.map((i) => i.id)).size;

function toggleFav(detail, force) {
  const item = normalizeItem(detail);
  if (!item) return;
  const idx = state.fav.findIndex((f) => f.id === item.id);
  const on = typeof force === 'boolean' ? force : idx === -1;
  if (on && idx === -1) state.fav.push({ id: item.id, title: item.title, img: item.img, href: item.href, price: item.price, options: item.options });
  if (!on && idx !== -1) state.fav.splice(idx, 1);
  saveFav();
}
const inFav = (id) => state.fav.some((f) => f.id === String(id));

// ---------- Дані товару з розмітки ----------
function productFrom(el) {
  const ctx = el.closest('[data-product-id], [data-product-title]') || el.closest('[data-product-card], [data-product]');
  if (!ctx) return null;
  const ds = ctx.dataset;
  const titleEl = ctx.querySelector('[data-product-name], .card-product__title, h1, h2, h3, h4');
  const title = ds.productTitle || (titleEl ? titleEl.textContent.trim() : '');
  if (!title && !ds.productId) return null;
  const imgEl = ctx.querySelector('img');
  const linkEl = ctx.querySelector('a[href]:not([href="#"])');
  let options = null;
  if (ds.productOptions) {
    try { options = JSON.parse(ds.productOptions); } catch (e) { options = null; }
  }
  return {
    id: ds.productId || slug(title),
    title,
    img: ds.productImg || (imgEl ? imgEl.currentSrc || imgEl.src : ''),
    href: ds.productHref || (linkEl ? linkEl.getAttribute('href') : './product.html'),
    price: ds.productPrice,
    options,
  };
}

const CART_BTN = '.btn-add-request, [data-add-to-cart], [data-add-request], [data-request-toggle]';
const FAV_BTN = '.btn-fav, [data-fav-toggle]';
const OWN = '[data-cart-modal], [data-fav-modal], .kit-block, [data-kit-static]';

function setPressed(btn, on, cls) {
  btn.classList.toggle(cls, on);
  btn.setAttribute('aria-pressed', String(on));
  const label = btn.querySelector('[data-request-label]');
  if (label && btn.dataset.labelOn) label.textContent = on ? btn.dataset.labelOn : btn.dataset.labelOff;
}

function syncButtons() {
  document.querySelectorAll(CART_BTN).forEach((btn) => {
    if (btn.closest(OWN)) return;
    const p = productFrom(btn);
    if (!p) return;
    setPressed(btn, inCart(p.id), btn.matches('.btn-add-request, [data-add-request]') ? 'is-added' : 'is-active');
  });
  document.querySelectorAll(FAV_BTN).forEach((btn) => {
    if (btn.closest(OWN)) return;
    const p = productFrom(btn);
    if (!p) return;
    setPressed(btn, inFav(p.id), 'is-active');
  });
}

// ---------- Лічильники ----------
function setCounter(el, n, label) {
  el.textContent = String(n);
  el.hidden = n === 0;
  const host = el.closest('a, button');
  if (host && label) host.setAttribute('aria-label', `${label}${n ? `, товарів: ${n}` : ''}`);
}

function updateCounters() {
  const c = cartProducts();
  document.querySelectorAll('[data-cart-count]').forEach((el) => setCounter(el, c, el.closest('.bottom-nav') ? '' : 'Кошик запиту'));
  document.querySelectorAll('[data-fav-count]').forEach((el) => setCounter(el, state.fav.length, el.closest('.bottom-nav') ? '' : 'Вибране'));
}

// ---------- Рендер: кошик ----------
let cartModal = null;
let favModal = null;
let openDetailKey = null;

function optionChips(item, idx, opt, optIdx, cls = '') {
  if (!opt || !opt.values.length) return '';
  return `<div class="card-option-list ${cls}" role="group" aria-label="${esc(opt.name)}">${opt.values
    .map(
      (v) =>
        `<button class="card-option${v === opt.value ? ' is-active' : ''}" type="button" aria-pressed="${v === opt.value}" data-cart-opt="${idx}" data-opt-index="${optIdx}" data-opt-value="${esc(v)}">${esc(v)}</button>`
    )
    .join('')}</div>`;
}

const qtyHtml = (idx, qty) =>
  `<div class="card-qty" role="group" aria-label="Кількість">
    <button class="card-qty__btn card-qty__btn--minus" type="button" aria-label="Менше" data-cart-act="minus" data-idx="${idx}"${qty <= 1 ? ' aria-disabled="true"' : ''}>-</button>
    <span class="card-qty__value" aria-live="polite">${qty}</span>
    <button class="card-qty__btn" type="button" aria-label="Більше" data-cart-act="plus" data-idx="${idx}">+</button>
  </div>`;

const removeHtml = (idx, title) =>
  `<button class="card-cart__remove" type="button" aria-label="Видалити «${esc(title)}» із запиту" data-cart-act="remove" data-idx="${idx}"><svg class="icon" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1.75 3.5h10.5M11.08 3.5v8.17c0 .58-.58 1.16-1.16 1.16H4.08c-.58 0-1.16-.58-1.16-1.16V3.5m1.75 0V2.33c0-.58.58-1.16 1.16-1.16h2.34c.58 0 1.16.58 1.16 1.16V3.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;

function cartItemHtml(item, idx) {
  const price = item.price != null ? money(item.price * item.qty) : '';
  const chips = optionChips(item, idx, item.options[0], 0);
  const titleBtn = `<button class="card-cart__title cart-item__open" type="button" data-cart-act="open" data-idx="${idx}" aria-expanded="false" aria-haspopup="dialog">${esc(item.title)}</button>`;
  const actions = `<div class="card-cart__actions">${qtyHtml(idx, item.qty)}${removeHtml(idx, item.title)}</div>`;
  const body = price
    ? `<div class="card-cart__row">${titleBtn}${actions}</div>
       <div class="card-cart__row">${chips || '<span></span>'}<p class="card-cart__price">${price}</p></div>`
    : `${titleBtn}${chips}`;
  return `<li class="cart-item${openDetailKey === lineKey(item) ? ' is-open' : ''}" data-key="${esc(lineKey(item))}">
    <div class="card-cart${price ? ' card-cart--price' : ''}" data-cart-line>
      <button class="card-cart__img cart-item__thumb" type="button" tabindex="-1" aria-hidden="true" data-cart-act="open" data-idx="${idx}">${item.img ? `<img src="${esc(item.img)}" alt="" loading="lazy" />` : ''}</button>
      <div class="card-cart__body">
        ${body}
        <div class="card-cart__mobile-bar">${qtyHtml(idx, item.qty)}${price ? `<p class="card-cart__price">${price}</p>` : '<span class="card-cart__price"></span>'}${removeHtml(idx, item.title)}</div>
      </div>
      ${price ? '' : actions}
    </div>
  </li>`;
}

// Після перерендеру повертаємо фокус на «ту саму» кнопку
function focusMemo(list, actAttr, keyOf) {
  const ae = document.activeElement;
  if (!ae || !list.contains(ae) || !ae.dataset[actAttr]) return () => {};
  const key = keyOf(ae);
  const act = ae.dataset[actAttr];
  return () => {
    const host = [...list.children].find((li) => li.dataset.key === key || li.dataset.id === key);
    const target = host && [...host.querySelectorAll(`[data-${actAttr.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${act}"]`)].find((b) => b.offsetParent !== null);
    target?.focus({ preventScroll: true });
  };
}

function renderCart() {
  if (!cartModal) return;
  const list = cartModal.querySelector('[data-cart-list]');
  const filled = cartModal.querySelector('[data-cart-filled]');
  const empty = cartModal.querySelector('[data-cart-empty]');
  const badge = cartModal.querySelector('.modal__badge');
  const total = cartModal.querySelector('[data-cart-total]');
  const n = state.cart.length;

  if (badge) badge.textContent = goodsLabel(n);
  filled.hidden = n === 0;
  empty.hidden = n !== 0;
  cartModal.classList.toggle('is-empty', n === 0);

  const restore = focusMemo(list, 'cartAct', (el) => el.closest('.cart-item')?.dataset.key);
  list.innerHTML = state.cart.map(cartItemHtml).join('');
  restore();
  const units = state.cart.reduce((s, i) => s + i.qty, 0);
  const sum = state.cart.reduce((s, i) => s + (i.price != null ? i.price * i.qty : 0), 0);
  total.innerHTML = `<span>${units} од.</span>${sum ? `<span aria-hidden="true">~</span><span>${money(sum)}</span>` : ''}`;

  // Дані для форми (popup.js показує їх у «Запит успішно надіслано»)
  const form = cartModal.querySelector('form[data-request-form]');
  if (form) {
    const rows = state.cart.map((i) => ({
      name: [i.title, i.options.map((o) => o.value).filter(Boolean).join(', ')].filter(Boolean).join(' — '),
      qty: `${i.qty} шт.`,
    }));
    form.dataset.requestItems = JSON.stringify(rows);
    const input = form.querySelector('[data-cart-items-input]');
    if (input) input.value = rows.map((r) => `${r.name}: ${r.qty}`).join('; ');
  }

  if (openDetailKey) {
    const idx = state.cart.findIndex((i) => lineKey(i) === openDetailKey);
    if (idx === -1) closeDetail();
    else renderDetail(idx, false);
  }
}

// ---------- «Відкритий товар» ----------
const detailEl = () => cartModal && cartModal.querySelector('[data-cart-detail]');
const detailBackdrop = () => cartModal && cartModal.querySelector('.cart-detail-backdrop');
const isMobile = () => window.matchMedia('(max-width: 767px)').matches;

function specRows(rows) {
  return `<dl class="cart-detail__specs">${rows
    .map(([k, v]) => `<div class="cart-detail__spec"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
    .join('')}</dl>`;
}

function detailHtml(item, idx) {
  const d = item.details || {};
  const marks = d.marks
    ? `<div class="cart-detail__marks">
        <div class="cart-detail__marks-main">
          <img class="cart-detail__ce" src="${IMG_CE}" alt="CE" width="17" height="12" />
          <span class="cart-detail__md">MD</span>
          ${d.risk ? `<span class="cart-detail__risk">Клас ризику: <b>${esc(d.risk)}</b></span>` : ''}
        </div>
        ${d.country ? `<span class="cart-detail__country">${d.flag ? `<img src="${esc(d.flag)}" alt="" width="16" height="16" />` : ''}<span class="cart-detail__country-name">${esc(d.country)}</span></span>` : ''}
      </div>`
    : '';
  const options = item.options
    .filter((o) => o.values.length)
    .map(
      (o, oi) => `<div class="cart-detail__option">
        <p class="cart-detail__prop">${esc(o.name)}: <b>${esc(o.value)}</b></p>
        ${optionChips(item, idx, o, item.options.indexOf(o))}
      </div>`
    )
    .join('');
  const tabs = [];
  if (d.info || (d.specs && d.specs.length)) {
    tabs.push({
      id: 'info',
      label: 'Осн. інформація',
      html: `${d.info ? `<div class="cart-detail__text"><h4 class="cart-detail__subtitle">Основна інформація</h4><p>${esc(d.info)}</p></div>` : ''}${d.specs ? `<div class="cart-detail__more" data-cart-more>${specRows(d.specs)}</div><button class="cart-detail__toggle" type="button" aria-expanded="true" data-cart-more-toggle><span>Показати менше</span><svg class="icon" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M10.5 8.75 7 5.25l-3.5 3.5" stroke="currentColor" stroke-width="1.17" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ''}`,
    });
  }
  if (d.description) tabs.push({ id: 'desc', label: 'Опис', html: `<div class="cart-detail__text"><h4 class="cart-detail__subtitle">Опис</h4><p>${esc(d.description)}</p></div>` });
  if (d.characteristics) tabs.push({ id: 'chars', label: 'Характеристики', html: `<div class="cart-detail__text"><h4 class="cart-detail__subtitle">Характеристики</h4></div>${specRows(d.characteristics)}` });
  const tabsHtml = tabs.length
    ? `<div class="cart-detail__tabs" data-tabs>
        <div class="tabs-product cart-detail__tablist" role="tablist">${tabs
          .map((t, i) => `<button class="tabs-product__tab${i === 0 ? ' is-active' : ''}" type="button" role="tab" data-tab="cd-${t.id}" aria-selected="${i === 0}"><span class="tabs-product__label">${t.label}</span></button>`)
          .join('')}</div>
        ${tabs.map((t, i) => `<div class="cart-detail__panel" role="tabpanel" data-tab-panel="cd-${t.id}"${i ? ' hidden' : ''}>${t.html}</div>`).join('')}
      </div>`
    : '';
  return `<div class="cart-detail__top">
      <div class="cart-detail__media">${item.img ? `<img src="${esc(item.img)}" alt="${esc(item.title)}" />` : ''}</div>
      <div class="cart-detail__info">
        <div class="cart-detail__info-main">
          <h3 class="cart-detail__title" id="cart-detail-title">${esc(item.title)}</h3>
          ${marks}
        </div>
        <a class="btn btn--outline btn--h38 btn--bc-gray50 cart-detail__more-link" href="${esc(item.href)}"><span class="btn__label">Детальніше</span><svg class="icon btn__icon-accent" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M4.08 4.08h5.84v5.84M4.08 9.92l5.84-5.84" stroke="currentColor" stroke-width="1.07" stroke-linecap="round"/></svg></a>
      </div>
    </div>
    ${options ? `<div class="cart-detail__options">${options}</div>` : ''}
    ${tabsHtml}`;
}

function positionDetail(idx) {
  const el = detailEl();
  if (!el || isMobile()) {
    if (el) el.style.removeProperty('top');
    return;
  }
  const win = cartModal.querySelector('.modal__window');
  const li = cartModal.querySelectorAll('.cart-item')[idx];
  if (!li) return;
  const wr = win.getBoundingClientRect();
  const lr = li.getBoundingClientRect();
  const h = el.offsetHeight;
  const minTop = 12;
  const maxTop = Math.max(minTop, wr.height - h - 12);
  const top = Math.min(Math.max(lr.top - wr.top, minTop), maxTop);
  el.style.top = `${top}px`;
  const center = lr.top - wr.top + lr.height / 2 - top;
  el.style.setProperty('--arrow-top', `${Math.min(Math.max(center, 24), h - 24)}px`);
}

function renderDetail(idx, focus = true) {
  const el = detailEl();
  const item = state.cart[idx];
  if (!el || !item) return;
  const body = el.querySelector('[data-cart-detail-body]');
  const scrollTop = body.scrollTop;
  const activeTab = body.querySelector('.tabs-product__tab.is-active')?.dataset.tab;
  body.innerHTML = detailHtml(item, idx);
  initTabs(body);
  if (activeTab && !focus) body.querySelector(`[data-tab="${activeTab}"]`)?.click();
  if (!focus) body.scrollTop = scrollTop;
  el.hidden = false;
  detailBackdrop().hidden = false;
  cartModal.classList.add('has-detail');
  cartModal.querySelectorAll('.cart-item').forEach((li, i) => {
    li.classList.toggle('is-open', i === idx);
    li.querySelectorAll('[data-cart-act="open"]').forEach((b) => b.setAttribute('aria-expanded', String(i === idx)));
  });
  requestAnimationFrame(() => {
    positionDetail(idx);
    el.classList.add('is-visible');
    if (focus) el.focus({ preventScroll: true });
  });
}

function openDetail(idx) {
  const item = state.cart[idx];
  if (!item) return;
  const key = lineKey(item);
  if (openDetailKey === key) {
    closeDetail(true);
    return;
  }
  openDetailKey = key;
  const body = detailEl()?.querySelector('[data-cart-detail-body]');
  if (body) body.scrollTop = 0;
  renderDetail(idx, true);
}

function closeDetail(restore = false) {
  const el = detailEl();
  if (!el || el.hidden) {
    openDetailKey = null;
    return;
  }
  const key = openDetailKey;
  openDetailKey = null;
  el.classList.remove('is-visible');
  cartModal.classList.remove('has-detail');
  detailBackdrop().hidden = true;
  el.hidden = true;
  cartModal.querySelectorAll('.cart-item').forEach((li) => {
    li.classList.remove('is-open');
    li.querySelectorAll('[data-cart-act="open"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  });
  if (restore && key) {
    const li = [...cartModal.querySelectorAll('.cart-item')].find((x) => x.dataset.key === key);
    li?.querySelector('.cart-item__open')?.focus({ preventScroll: true });
  }
}

function setOption(idx, optIdx, value) {
  const item = state.cart[idx];
  if (!item || !item.options[optIdx]) return;
  const wasOpen = openDetailKey === lineKey(item);
  item.options[optIdx].value = value;
  // Злиття з таким самим рядком
  const key = lineKey(item);
  const dupIdx = state.cart.findIndex((i, n) => n !== idx && lineKey(i) === key);
  if (dupIdx !== -1) {
    state.cart[dupIdx].qty += item.qty;
    state.cart.splice(idx, 1);
  }
  if (wasOpen) openDetailKey = key;
  saveCart();
}

// ---------- Рендер: вибране ----------
function favItemHtml(item) {
  const on = inCart(item.id);
  return `<li class="fav-modal__item" data-id="${esc(item.id)}">
    <article class="card-fav">
      <div class="card-fav__img">${item.img ? `<img src="${esc(item.img)}" alt="" loading="lazy" />` : ''}</div>
      <div class="card-fav__body">
        <h3 class="card-fav__title"><a href="${esc(item.href || './product.html')}">${esc(item.title)}</a></h3>
        <div class="card-fav__actions">
          <button class="card-fav__remove" type="button" aria-label="Видалити «${esc(item.title)}» з вибраного" data-fav-act="remove" data-id="${esc(item.id)}"><svg class="icon" width="15" height="15" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1.75 3.5h10.5M11.08 3.5v8.17c0 .58-.58 1.16-1.16 1.16H4.08c-.58 0-1.16-.58-1.16-1.16V3.5m1.75 0V2.33c0-.58.58-1.16 1.16-1.16h2.34c.58 0 1.16.58 1.16 1.16V3.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <button class="card-fav__request${on ? ' is-active' : ''}" type="button" aria-pressed="${on}" data-fav-act="request" data-id="${esc(item.id)}"><svg class="icon" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10 7.33 9.33 13.33M12.67 7.33 10 2.67M1.33 7.33h13.34M2.33 7.33l1.07 4.94c.06.3.23.58.47.77.25.2.55.3.86.3h6.54c.31 0 .61-.1.86-.3.24-.19.41-.47.47-.77l1.13-4.94M3 10.33h10M3.33 7.33 6 2.67M6 7.33l.67 6" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${on ? 'Додано до запиту' : 'Додати до запиту'}</span></button>
        </div>
      </div>
    </article>
  </li>`;
}

function filterFav() {
  if (!favModal) return;
  const q = (favModal.querySelector('[data-fav-search]')?.value || '').trim().toLowerCase();
  let shown = 0;
  favModal.querySelectorAll('.fav-modal__item').forEach((li) => {
    const item = state.fav.find((f) => f.id === li.dataset.id);
    const ok = !q || (item && item.title.toLowerCase().includes(q));
    li.hidden = !ok;
    if (ok) shown += 1;
  });
  const nothing = favModal.querySelector('[data-fav-nothing]');
  if (nothing) nothing.hidden = !(state.fav.length && !shown);
}

function renderFav() {
  if (!favModal) return;
  const n = state.fav.length;
  const badge = favModal.querySelector('.modal__badge');
  if (badge) badge.textContent = goodsLabel(n);
  const clear = favModal.querySelector('.modal__clear');
  if (clear) clear.hidden = n === 0;
  const list = favModal.querySelector('[data-fav-list]');
  const restore = focusMemo(list, 'favAct', (el) => el.dataset.id);
  list.innerHTML = state.fav.map(favItemHtml).join('');
  restore();
  favModal.querySelector('[data-fav-empty]').hidden = n !== 0;
  favModal.classList.toggle('is-empty', n === 0);
  const checkout = favModal.querySelector('[data-fav-checkout]');
  if (checkout) checkout.disabled = n === 0;
  filterFav();
}

function update() {
  updateCounters();
  syncButtons();
  renderCart();
  renderFav();
}

// ---------- Події ----------
function onDocClick(e) {
  const t = e.target;
  if (!(t instanceof Element)) return;

  // Кнопки на картках товарів (кіт): оновлюємо сховище, візуальний стан — після обробників кіту
  const cartBtn = t.closest(CART_BTN);
  if (cartBtn && !cartBtn.closest(OWN) && !cartBtn.disabled) {
    const p = productFrom(cartBtn);
    if (p) {
      if (inCart(p.id)) removeFromCart(p.id);
      else addToCart(p);
      setTimeout(syncButtons);
    }
    return;
  }
  const favBtn = t.closest(FAV_BTN);
  if (favBtn && !favBtn.closest(OWN)) {
    const p = productFrom(favBtn);
    if (p) {
      toggleFav(p);
      setTimeout(syncButtons);
    }
  }
}

function onCartClick(e) {
  const t = e.target;
  if (!(t instanceof Element)) return;

  const act = t.closest('[data-cart-act]');
  if (act) {
    e.stopPropagation();
    const idx = Number(act.dataset.idx);
    const item = state.cart[idx];
    if (!item) return;
    switch (act.dataset.cartAct) {
      case 'plus':
        item.qty += 1;
        saveCart();
        break;
      case 'minus':
        if (item.qty > 1) {
          item.qty -= 1;
          saveCart();
        }
        break;
      case 'remove':
        if (openDetailKey === lineKey(item)) closeDetail();
        state.cart.splice(idx, 1);
        saveCart();
        cartModal.querySelector('.cart-item__open, .modal-empty__btn')?.focus({ preventScroll: true });
        break;
      case 'open':
        openDetail(idx);
        break;
      default:
    }
    return;
  }

  const opt = t.closest('[data-cart-opt]');
  if (opt) {
    e.stopPropagation();
    setOption(Number(opt.dataset.cartOpt), Number(opt.dataset.optIndex), opt.dataset.optValue);
    return;
  }

  const moreToggle = t.closest('[data-cart-more-toggle]');
  if (moreToggle) {
    const more = moreToggle.parentElement.querySelector('[data-cart-more]');
    const open = moreToggle.getAttribute('aria-expanded') !== 'true';
    moreToggle.setAttribute('aria-expanded', String(open));
    moreToggle.querySelector('span').textContent = open ? 'Показати менше' : 'Показати більше';
    more?.classList.toggle('is-collapsed', !open);
    return;
  }

  if (t.closest('[data-cart-detail-close]')) {
    closeDetail(true);
    return;
  }

  // Клік поза карткою «Про товар» — закрити її
  if (openDetailKey && !t.closest('[data-cart-detail]')) closeDetail();
}

function onFavClick(e) {
  const t = e.target;
  if (!(t instanceof Element)) return;
  const act = t.closest('[data-fav-act]');
  if (act) {
    e.stopPropagation();
    const id = act.dataset.id;
    const item = state.fav.find((f) => f.id === id);
    if (!item) return;
    if (act.dataset.favAct === 'remove') {
      toggleFav(item, false);
      favModal.querySelector('.card-fav__remove, [data-fav-search]')?.focus({ preventScroll: true });
    } else if (inCart(id)) removeFromCart(id);
    else addToCart({ ...item, qty: 1 });
    return;
  }
  if (t.closest('.modal__clear')) {
    state.fav = [];
    saveFav();
    favModal.querySelector('[data-fav-search]')?.focus({ preventScroll: true });
    return;
  }
  if (t.closest('[data-fav-checkout]')) {
    state.fav.forEach((f) => {
      if (!inCart(f.id)) state.cart.push(normalizeItem({ ...f, qty: 1 }));
    });
    saveCart();
    openModal('cart', t.closest('button'));
  }
}

// Esc: спершу закриває картку «Про товар», а не всю модалку
function onKeydown(e) {
  if (e.key === 'Escape' && openDetailKey && cartModal && cartModal.classList.contains('is-open')) {
    e.stopImmediatePropagation();
    e.preventDefault();
    closeDetail(true);
  }
}

// Іконки хедера / нижньої навігації → модалки
function wireOpeners() {
  const isFav = (el) => /вибране/i.test(el.getAttribute('aria-label') || el.textContent || '');
  const isCart = (el) => /кошик/i.test(el.getAttribute('aria-label') || el.textContent || '');
  document
    .querySelectorAll('.header__icon-btn, .mhead__btn, .bottom-nav__item, [data-cart-count], [data-fav-count]')
    .forEach((node) => {
      const el = node.matches('[data-cart-count], [data-fav-count]') ? node.closest('a, button') : node;
      if (!el || el.hasAttribute('data-modal-open') || el.closest(OWN)) return;
      if (el.hasAttribute('data-menu') || el.hasAttribute('data-search-open')) return;
      if (node.matches('[data-cart-count]') || isCart(el)) el.setAttribute('data-modal-open', 'cart');
      else if (node.matches('[data-fav-count]') || isFav(el)) el.setAttribute('data-modal-open', 'favorites');
      else return;
      if (el.tagName === 'A') {
        el.setAttribute('role', 'button');
        el.setAttribute('aria-haspopup', 'dialog');
      }
    });
}

function load() {
  const cart = read(KEY_CART);
  const fav = read(KEY_FAV);
  const seeded = read(KEY_SEEDED);
  state.cart = Array.isArray(cart)
    ? cart.filter((c) => c && c.id).map((c) => ({ ...normalizeItem(c), details: c.details || null }))
    : [];
  state.fav = Array.isArray(fav) ? fav.filter((f) => f && f.id) : [];
  if (!seeded && !state.cart.length && !state.fav.length) {
    state.cart = SEED_CART.map((i) => ({ ...normalizeItem(i), details: i.details }));
    state.fav = SEED_FAV.map((f) => ({ ...f }));
    write(KEY_CART, state.cart);
    write(KEY_FAV, state.fav);
    write(KEY_SEEDED, true);
  }
  // Демо-деталі для товарів зі старих записів
  state.cart.forEach((i) => {
    if (!i.details && i.id.startsWith('sigma-8kbs')) i.details = SIGMA_DETAILS;
  });
}

export default function init() {
  if (document.documentElement.dataset.cartReady) return;
  document.documentElement.dataset.cartReady = '1';

  cartModal = document.querySelector('[data-cart-modal]');
  favModal = document.querySelector('[data-fav-modal]');

  load();
  wireOpeners();

  document.addEventListener('click', onDocClick, true);
  cartModal?.addEventListener('click', onCartClick);
  favModal?.addEventListener('click', onFavClick);
  favModal?.querySelector('[data-fav-search]')?.addEventListener('input', filterFav);
  document.addEventListener('keydown', onKeydown, true);

  cartModal?.addEventListener('modal:close', () => closeDetail());
  cartModal?.querySelector('.modal__body')?.addEventListener('scroll', () => {
    if (openDetailKey && !isMobile()) {
      const idx = state.cart.findIndex((i) => lineKey(i) === openDetailKey);
      positionDetail(idx);
    }
  }, { passive: true });
  window.addEventListener('resize', () => {
    if (!openDetailKey) return;
    positionDetail(state.cart.findIndex((i) => lineKey(i) === openDetailKey));
  });

  // Публічні події
  document.addEventListener('cart:add', (e) => addToCart(e.detail));
  document.addEventListener('cart:remove', (e) => e.detail && removeFromCart(e.detail.id));
  document.addEventListener('favorites:toggle', (e) => e.detail && toggleFav(e.detail, e.detail.on));
  document.addEventListener('cart:open', () => openModal('cart'));
  document.addEventListener('favorites:open', () => openModal('favorites'));

  // Успішна відправка форми кошика → очищення
  document.addEventListener('request:sent', (e) => {
    const form = e.detail && e.detail.form;
    if (!form || !cartModal || !cartModal.contains(form)) return;
    closeDetail();
    state.cart = [];
    saveCart();
  });

  // Синхронізація між вкладками
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY_CART && e.key !== KEY_FAV) return;
    load();
    update();
  });

  // Нові картки, підвантажені іншими скриптами (каталог, пошук…)
  let pending = false;
  new MutationObserver(() => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      syncButtons();
    });
  }).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });

  update();
}
