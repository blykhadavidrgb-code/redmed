// JS для групи buttons: копіювання номера, «Показати більше/менше»,
// «Додати до запиту», вибір месенджера, перемикач «Вибране».

const COPIED_MS = 1500;

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  // Запасний варіант для http / старих браузерів
  return new Promise((resolve, reject) => {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy') ? resolve() : reject(new Error('copy failed'));
    } catch (err) {
      reject(err);
    } finally {
      area.remove();
    }
  });
}

function onCopy(btn) {
  const text = (btn.dataset.copy || btn.textContent || '').trim();
  if (!text) return;
  copyText(text)
    .then(() => {
      btn.classList.add('is-copied');
      clearTimeout(btn._copiedTimer);
      btn._copiedTimer = setTimeout(() => btn.classList.remove('is-copied'), COPIED_MS);
    })
    .catch(() => {});
}

// [data-more-toggle] — «Показати більше / менше».
// Ціль розгортання (необов'язково): data-more-target="#id" — перемикає атрибут hidden.
function onMore(btn) {
  const open = btn.getAttribute('aria-expanded') !== 'true';
  btn.setAttribute('aria-expanded', String(open));
  btn.classList.toggle('is-open', open);
  const label = btn.querySelector('.btn-more__label');
  if (label) label.textContent = open ? btn.dataset.labelOpen : btn.dataset.label;
  const target = btn.dataset.moreTarget && document.querySelector(btn.dataset.moreTarget);
  if (target) target.hidden = !open;
}

// [data-messenger] — у межах одного батьківського блоку обраний лише один месенджер
function onMessenger(btn) {
  const group = btn.closest('[data-messenger-group]') || btn.parentElement;
  group.querySelectorAll('[data-messenger]').forEach((el) => {
    if (el !== btn) el.setAttribute('aria-pressed', 'false');
  });
  btn.setAttribute('aria-pressed', 'true');
}

export default function init() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest(
      '[data-copy], [data-more-toggle], [data-add-request], [data-messenger], [data-toggle-pressed]'
    );
    if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
    // Демо-стани на сторінці UI-кіту не перемикаємо
    if (btn.closest('[data-kit-static]')) return;

    if (btn.hasAttribute('data-copy')) onCopy(btn);
    else if (btn.hasAttribute('data-more-toggle')) onMore(btn);
    else if (btn.hasAttribute('data-add-request')) {
      const added = btn.classList.toggle('is-added');
      btn.setAttribute('aria-pressed', String(added));
    } else if (btn.hasAttribute('data-messenger')) onMessenger(btn);
    else if (btn.hasAttribute('data-toggle-pressed')) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('aria-pressed') !== 'true'));
    }
  });
}
