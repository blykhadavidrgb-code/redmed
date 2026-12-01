// Меню хедера: desktop mega-menu ([data-menu] → [data-menu-panel]), «Зв'язок» ([data-contact-open]),
// мобільне меню з підменю ([data-mmenu], тригери в bottom-nav [data-mmenu-trigger]).
// Перемикач мови — у src/js/kit/forms.js (тут лише синхронізація екземплярів і затемнення на мобайлі).

const DESKTOP = window.matchMedia('(min-width: 1024px)');
const CLOSE_MS = 250;

function plural(n, one, few, many) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

/** Каталог: розкладка адаптується до кількості напрямів */
function initCatalogLayout() {
  document.querySelectorAll('.mega [data-catalog-list]').forEach((list) => {
    const items = [...list.children];
    const n = items.length;
    const cols = 3;
    const cards = list.querySelector('.dir-card') !== null;
    list.classList.toggle('menu-cat__list--cards', cards);
    const rows = Math.max(1, Math.ceil(n / cols));
    list.style.setProperty('--rows', rows);
    items.forEach((item, i) => item.classList.toggle('is-col-end', !cards && ((i + 1) % rows === 0 || i === n - 1)));
  });
  const first = document.querySelector('[data-catalog-list]');
  if (first) {
    const n = first.children.length;
    document.querySelectorAll('[data-catalog-count-text]').forEach((el) => {
      el.textContent = `${n} ${plural(n, 'напрям', 'напрями', 'напрямів')} медичного обладнання`;
    });
  }
}

/** Виробники: таби-напрями фільтрують список ([data-dirs]) */
function initMakers() {
  document.querySelectorAll('[data-makers]').forEach((box) => {
    const list = box.querySelector('[data-makers-list]');
    const scroll = box.querySelector('[data-makers-scroll]');
    if (!list) return;
    const filter = (id) => {
      [...list.children].forEach((li) => {
        li.hidden = id !== 'all' && !(li.dataset.dirs || '').split(' ').includes(id);
      });
      if (scroll) { scroll.scrollTop = 0; updateEnd(); }
    };
    const updateEnd = () => {
      if (!scroll) return;
      scroll.classList.toggle('is-end', scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 2);
    };
    box.addEventListener('tabs:change', (e) => filter(e.detail.id));
    // Fallback, якщо kit-таби не ініціалізовані
    box.querySelectorAll('[data-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        if (box.dataset.tabsReady) return;
        box.querySelectorAll('[data-tab]').forEach((t) => {
          const on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', String(on));
        });
        filter(tab.dataset.tab);
      });
      // Desktop: перемикання табу наведенням (з невеликою затримкою)
      let timer;
      tab.addEventListener('mouseenter', () => {
        if (!DESKTOP.matches || !tab.closest('.mega')) return;
        timer = setTimeout(() => { if (!tab.classList.contains('is-active')) tab.click(); }, 120);
      });
      tab.addEventListener('mouseleave', () => clearTimeout(timer));
    });
    scroll?.addEventListener('scroll', updateEnd, { passive: true });
  });
}

export default function init() {
  const header = document.querySelector('[data-header]:not(.header--static)');
  const overlay = document.querySelector('[data-menu-overlay]');
  if (!header || !overlay) return;

  initCatalogLayout();
  initMakers();

  const root = document.documentElement;
  const mmenu = document.querySelector('[data-mmenu]');
  const contactPanel = document.querySelector('[data-menu-panel="contact"]');
  const deskTriggers = [...header.querySelectorAll('.header__desktop [data-menu]')];
  const contactTriggers = () => [...document.querySelectorAll('[data-contact-open]')].filter((b) => !b.closest('.header--static, .kit-forms-mobile'));

  let current = null; // { name, panel, trigger }
  let overlayOwner = null; // 'menu' | 'lang' | null
  let hideTimer;

  const isVisible = (el) => !!el && el.getClientRects().length > 0;

  // ---------- Overlay ----------
  const showOverlay = (owner) => {
    overlayOwner = owner;
    clearTimeout(overlay._t);
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add('is-open'));
  };
  const hideOverlay = () => {
    overlayOwner = null;
    overlay.classList.remove('is-open');
    overlay._t = setTimeout(() => { if (!overlayOwner) overlay.hidden = true; }, CLOSE_MS);
  };

  // ---------- Позиціонування ----------
  const position = () => {
    const mhead = mmenu && !mmenu.hidden ? mmenu.querySelector('.mmenu__panel.is-current .mhead') : null;
    const ref = mhead && isVisible(mhead) ? mhead : header;
    root.style.setProperty('--menu-top', `${Math.max(0, Math.round(ref.getBoundingClientRect().bottom))}px`);
    if (!current) return;
    const { panel, trigger } = current;
    const vw = document.documentElement.clientWidth;
    if (current.name === 'about' && trigger) {
      const r = trigger.getBoundingClientRect();
      const w = panel.offsetWidth || 300;
      const gutter = parseFloat(getComputedStyle(root).getPropertyValue('--gutter')) || 16;
      const left = Math.min(Math.max(r.left + r.width / 2 - w / 2, gutter), vw - gutter - w);
      root.style.setProperty('--menu-left', `${Math.round(left)}px`);
    }
    if (current.name === 'contact' && trigger && DESKTOP.matches) {
      root.style.setProperty('--menu-right', `${Math.round(vw - trigger.getBoundingClientRect().right)}px`);
    } else if (current.name === 'contact') {
      root.style.removeProperty('--menu-right');
    }
  };

  // ---------- Відкриття / закриття панелей ----------
  const setTriggerState = (trigger, on) => {
    if (!trigger) return;
    trigger.classList.toggle('is-open', on);
    trigger.setAttribute('aria-expanded', String(on));
  };

  const close = ({ keepOverlay = false } = {}) => {
    if (!current) return;
    const { panel, trigger } = current;
    current = null;
    setTriggerState(trigger, false);
    panel.classList.remove('is-open');
    clearTimeout(panel._t);
    panel._t = setTimeout(() => { if (!panel.classList.contains('is-open')) panel.hidden = true; }, 200);
    if (!keepOverlay && overlayOwner === 'menu') hideOverlay();
  };

  const open = (name, trigger) => {
    const panel = name === 'contact' ? contactPanel : document.querySelector(`.mega[data-menu-panel="${name}"]`);
    if (!panel) return;
    if (current && current.panel === panel) {
      // інший тригер тієї ж панелі (напр. «Зв'язок» у мобільному меню)
      setTriggerState(current.trigger, false);
      current.trigger = trigger;
      setTriggerState(trigger, true);
      position();
      return;
    }
    close({ keepOverlay: true });
    current = { name, panel, trigger };
    setTriggerState(trigger, true);
    clearTimeout(panel._t);
    panel.hidden = false;
    position();
    requestAnimationFrame(() => panel.classList.add('is-open'));
    showOverlay('menu');
    if (name === 'makers') panel.querySelector('[data-makers-scroll]')?.dispatchEvent(new Event('scroll'));
  };

  const toggle = (name, trigger) => {
    if (current && current.trigger === trigger) close();
    else open(name, trigger);
  };

  // Desktop-тригери: клік відкриває/закриває; коли меню вже відкрите — наведення перемикає
  deskTriggers.forEach((trigger) => {
    const name = trigger.dataset.menu;
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      // клік одразу після відкриття наведенням не закриває меню
      if (current && current.trigger === trigger && current.hoverAt && Date.now() - current.hoverAt < 700) return;
      toggle(name, trigger);
    });
    let timer;
    trigger.addEventListener('mouseenter', () => {
      if (!current || current.name === 'contact' || current.trigger === trigger) return;
      timer = setTimeout(() => { open(name, trigger); if (current) current.hoverAt = Date.now(); }, 150);
    });
    trigger.addEventListener('mouseleave', () => clearTimeout(timer));
  });

  // «Зв'язок»
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-contact-open]');
    if (!btn || !contactPanel || btn.closest('.header--static, .kit-forms-mobile')) return;
    e.preventDefault();
    toggle('contact', btn);
  });

  // ---------- Мобільне меню ----------
  const bottomItems = [...document.querySelectorAll('.bottom-nav:not(.bottom-nav--static) .bottom-nav__item')];
  const mmTriggers = [...document.querySelectorAll('[data-mmenu-trigger]')].filter((t) => !t.closest('.bottom-nav--static'));
  const initialActive = bottomItems.filter((i) => i.classList.contains('is-active'));
  let mmPanel = null;

  const setBottomActive = (panelName) => {
    const target = mmTriggers.find((t) => t.dataset.mmenuTrigger === (panelName === 'catalog' ? 'catalog' : 'main'));
    bottomItems.forEach((i) => i.classList.toggle('is-active', panelName ? i === target : initialActive.includes(i)));
    mmTriggers.forEach((t) => t.setAttribute('aria-expanded', String(!!panelName && t === target)));
  };

  const setPanel = (name) => {
    if (!mmenu) return;
    mmPanel = name;
    mmenu.querySelectorAll('[data-mmenu-panel]').forEach((p) => {
      const pn = p.dataset.mmenuPanel;
      p.classList.toggle('is-current', pn === name);
      p.classList.toggle('is-behind', pn === 'main' && name !== 'main');
      p.setAttribute('aria-hidden', String(pn !== name));
      if ('inert' in p) p.inert = pn !== name;
    });
    const body = mmenu.querySelector(`[data-mmenu-panel="${name}"] .mmenu__body`);
    if (body) body.scrollTop = 0;
    document.body.classList.toggle('is-mmenu-main', name === 'main');
    setBottomActive(name);
  };

  const openMmenu = (name = 'main') => {
    if (!mmenu) return;
    close();
    clearTimeout(mmenu._t);
    const wasHidden = mmenu.hidden;
    mmenu.hidden = false;
    document.body.classList.add('is-mmenu-open');
    if (wasHidden) {
      // підменю з bottom-nav відкривається одразу, без анімації ковзання
      mmenu.querySelectorAll('.mmenu__panel').forEach((p) => { p.style.transition = 'none'; });
      setPanel(name);
      requestAnimationFrame(() => {
        mmenu.querySelectorAll('.mmenu__panel').forEach((p) => { p.style.transition = ''; });
        mmenu.classList.add('is-open');
      });
    } else {
      setPanel(name);
    }
    position();
  };

  const closeMmenu = () => {
    if (!mmenu || mmenu.hidden) return;
    if (current?.trigger && mmenu.contains(current.trigger)) close();
    mmenu.classList.remove('is-open');
    document.body.classList.remove('is-mmenu-open', 'is-mmenu-main');
    mmPanel = null;
    setBottomActive(null);
    mmenu._t = setTimeout(() => { mmenu.hidden = true; position(); }, CLOSE_MS);
  };

  mmTriggers.forEach((t) => {
    t.addEventListener('click', (e) => {
      e.preventDefault();
      const name = t.dataset.mmenuTrigger;
      const isOpen = mmenu && !mmenu.hidden && mmenu.classList.contains('is-open');
      if (isOpen && (mmPanel === name || (name === 'main' && mmPanel !== 'catalog'))) closeMmenu();
      else openMmenu(name);
    });
  });

  mmenu?.addEventListener('click', (e) => {
    const openBtn = e.target.closest('[data-mmenu-open]');
    if (openBtn) { setPanel(openBtn.dataset.mmenuOpen); return; }
    if (e.target.closest('[data-mmenu-back]')) { setPanel('main'); return; }
    if (e.target.closest('[data-mmenu-close]')) closeMmenu();
  });

  // Інші глобальні дії закривають меню (модалки, пошук)
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-modal-open], [data-search-open]')) {
      close();
      closeMmenu();
    }
  });

  // ---------- Закриття по кліку поза меню ----------
  document.addEventListener('click', (e) => {
    if (current) {
      const inside = e.target.closest('.mega, .phones, [data-contact-open]') || deskTriggers.some((t) => t.contains(e.target));
      if (!inside) close();
    }
    // Затемнення під відкритим перемикачем мови на мобайлі
    const langOpen = [...document.querySelectorAll('.header [data-lang].is-open')].some(isVisible);
    if (langOpen && !DESKTOP.matches && !current && overlayOwner !== 'lang') { position(); showOverlay('lang'); }
    else if (!langOpen && overlayOwner === 'lang') hideOverlay();
  });

  overlay.addEventListener('click', () => { close(); if (overlayOwner === 'lang') hideOverlay(); });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (current) {
      const t = current.trigger;
      close();
      t?.focus();
    } else if (overlayOwner === 'lang') {
      hideOverlay();
    } else if (mmenu && !mmenu.hidden) {
      closeMmenu();
    }
  });

  // ---------- Синхронізація перемикачів мови ----------
  document.addEventListener('lang:change', (e) => {
    const code = e.detail?.lang;
    document.querySelectorAll('[data-lang-item]').forEach((i) => {
      const on = i.dataset.langItem === code;
      i.classList.toggle('is-active', on);
      i.setAttribute('aria-selected', String(on));
    });
  });

  // ---------- Resize / breakpoint ----------
  let raf;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(position);
  });
  window.addEventListener('scroll', () => { if (current || overlayOwner) position(); }, { passive: true });
  DESKTOP.addEventListener('change', () => {
    close();
    closeMmenu();
    if (overlayOwner) hideOverlay();
  });
  position();
}
