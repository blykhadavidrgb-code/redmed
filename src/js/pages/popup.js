// =====================================================
// Форми заявки: будь-яка form[data-request-form] на сайті
// (поп-ап #modal-request, форма зворотного зв'язку на головній …)
//
// Конвенції розмітки:
//   обгортка поля  — [data-field] або кіт .field (у ній .field__error для тексту помилки)
//   поле           — input/textarea з name; обов'язкове — required
//   телефон        — input[data-phone-mask] (маска кіту, 10 цифр)
//   email          — input[type="email"]
//   месенджер      — [data-messenger-group] з кнопками [data-messenger] (aria-pressed), data-name="messenger"
//   чипи           — [data-chip-group data-name="interest"] з кнопками [data-chip]; data-required — мін. 1 обраний
//   товари         — необов'язково: form[data-request-items='[{"name":"…","qty":"1 шт."}]']
//   кнопка         — button[type="submit"]
//   успіх          — form[data-success-modal="<id>"] — відкрити свою модалку замість "request-success"
//                    (напр. «Пропозицію надіслано» на Контактах). Форма може бути всередині будь-якої
//                    модалки: openModal() кіту сам закриває поточну перед відкриттям нової.
//   подія          — document 'request:sent' {detail: {form, code, data}} — до скидання форми (кошик очищує список)
//   подія          — після успіху на формі спрацьовує CustomEvent 'request:success' {detail: {code, data}}
//
// Валідація при submit і на blur. Відправка імітується (800 мс, payload у console),
// далі — форма скидається, відкривається модалка "request-success".
// =====================================================
import { openModal } from '../kit/modals.js';

const SUBMIT_DELAY = 800;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const MESSAGES = {
  required: 'Заповніть це поле',
  phone: 'Введіть номер повністю',
  email: 'Введіть коректний email',
  chips: 'Оберіть хоча б один варіант',
};

const LABELS = {
  name: "Ім'я",
  phone: 'Телефон',
  email: 'Email',
  messenger: 'Канал звʼязку',
  interest: 'Що цікавить',
  comment: 'Коментар',
  company: 'Компанія',
  city: 'Місто',
};

// ---------- Поля ----------
const fieldOf = (input) => input.closest('[data-field], .field') || input.parentElement;

function errorEl(field) {
  let el = field.querySelector('.field__error, [data-field-error]');
  if (!el) {
    el = document.createElement('span');
    el.className = 'field__error';
    field.appendChild(el);
  }
  return el;
}

function setError(field, message) {
  if (!field) return;
  if (message) {
    errorEl(field).textContent = message;
    field.classList.add('is-error');
  } else {
    field.classList.remove('is-error');
  }
  field.querySelectorAll('input, textarea, select').forEach((i) => {
    if (message) i.setAttribute('aria-invalid', 'true');
    else i.removeAttribute('aria-invalid');
  });
}

function checkInput(input) {
  const value = input.value.trim();
  if (input.hasAttribute('data-phone-mask')) {
    const digits = value.replace(/\D/g, '').length;
    if (!digits) return input.required ? MESSAGES.required : '';
    return digits < 10 ? MESSAGES.phone : '';
  }
  if (!value) return input.required ? MESSAGES.required : '';
  if (input.type === 'email' && !EMAIL_RE.test(value)) return MESSAGES.email;
  return '';
}

function validateInput(input) {
  const message = checkInput(input);
  setError(fieldOf(input), message);
  return !message;
}

function chipGroups(form) {
  return [...form.querySelectorAll('[data-chip-group]')];
}

function selectedChips(group) {
  return [...group.querySelectorAll('[data-chip]')]
    .filter((c) => c.classList.contains('is-active') || c.getAttribute('aria-pressed') === 'true')
    .map((c) => (c.dataset.value || c.textContent).trim());
}

function validateChips(group) {
  if (!group.hasAttribute('data-required')) return true;
  const ok = selectedChips(group).length > 0;
  group.classList.toggle('is-error', !ok);
  let err = group.parentElement.querySelector('[data-chip-error]');
  if (!ok && !err) {
    err = document.createElement('p');
    err.className = 'popup-form__group-error';
    err.setAttribute('data-chip-error', '');
    err.textContent = MESSAGES.chips;
    group.after(err);
  }
  if (err) err.hidden = ok;
  return ok;
}

const inputs = (form) =>
  [...form.querySelectorAll('input[name], textarea[name], select[name]')].filter((i) => i.type !== 'hidden' && !i.disabled);

function validateForm(form) {
  let firstInvalid = null;
  inputs(form).forEach((input) => {
    if (!validateInput(input) && !firstInvalid) firstInvalid = input;
  });
  chipGroups(form).forEach((group) => {
    if (!validateChips(group) && !firstInvalid) firstInvalid = group.querySelector('[data-chip]');
  });
  if (firstInvalid) firstInvalid.focus({ preventScroll: false });
  return !firstInvalid;
}

// ---------- Дані ----------
function messengerValue(form) {
  const btn = form.querySelector('[data-messenger][aria-pressed="true"], [data-messenger].is-active');
  if (!btn) return '';
  return (btn.dataset.value || btn.querySelector('.btn-messenger__label')?.textContent || '').trim();
}

function collect(form) {
  const data = {};
  new FormData(form).forEach((value, key) => {
    const v = String(value).trim();
    if (v) data[key] = v;
  });
  if (data.phone && !data.phone.startsWith('+')) data.phone = `+38 ${data.phone}`;
  const messenger = messengerValue(form);
  if (messenger) data[form.querySelector('[data-messenger-group]')?.dataset.name || 'messenger'] = messenger;
  chipGroups(form).forEach((group) => {
    const values = selectedChips(group);
    if (values.length) data[group.dataset.name || 'interest'] = values;
  });
  return data;
}

function resetForm(form) {
  form.reset();
  form.querySelectorAll('.is-error').forEach((el) => el.classList.remove('is-error'));
  form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  form.querySelectorAll('[data-dirty]').forEach((el) => delete el.dataset.dirty);
  form.querySelectorAll('[data-chip-error]').forEach((el) => (el.hidden = true));
  form.querySelectorAll('[data-chip]').forEach((c) => {
    c.classList.remove('is-active');
    c.setAttribute('aria-pressed', 'false');
  });
  // Месенджер — повертаємо перший варіант (як у макеті за замовчуванням)
  form.querySelectorAll('[data-messenger-group]').forEach((group) => {
    group.querySelectorAll('[data-messenger]').forEach((b, i) => b.setAttribute('aria-pressed', String(i === 0)));
  });
}

// ---------- Модалка успіху ----------
let lastRequest = null;

function requestCode() {
  const n = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `#RM-${new Date().getFullYear()}-${n}`;
}

function summaryRows(form, data) {
  try {
    const items = JSON.parse(form.dataset.requestItems || 'null');
    if (Array.isArray(items) && items.length) return items.map((it) => [it.name, it.qty || '']);
  } catch (e) { /* ignore */ }
  return Object.entries(data)
    .filter(([key]) => key !== 'source')
    .map(([key, value]) => [LABELS[key] || key, Array.isArray(value) ? value.join(', ') : value]);
}

function renderSuccess(form, data, code) {
  const modal = document.getElementById('modal-request-success');
  if (!modal) return false;
  const copy = modal.querySelector('[data-copy]');
  if (copy) {
    copy.dataset.copy = code;
    copy.setAttribute('aria-label', `Копіювати номер заявки ${code}`);
    const span = copy.querySelector('span');
    if (span) span.textContent = code;
  }
  const list = modal.querySelector('[data-success-summary]');
  if (list) {
    list.replaceChildren(
      ...summaryRows(form, data).map(([name, value], i) => {
        const li = document.createElement('li');
        li.className = 'popup-success__item';
        li.innerHTML =
          '<span class="popup-success__name"><span class="popup-success__num"></span><span class="popup-success__label"></span></span>' +
          '<span class="popup-success__line" aria-hidden="true"></span><span class="popup-success__value"></span>';
        li.querySelector('.popup-success__num').textContent = `${i + 1}.`;
        li.querySelector('.popup-success__label').textContent = name;
        li.querySelector('.popup-success__value').textContent = value;
        return li;
      })
    );
  }
  return true;
}

function mailBody() {
  if (!lastRequest) return '';
  const lines = summaryRows(lastRequest.form, lastRequest.data).map(([k, v], i) => `${i + 1}. ${k}: ${v}`);
  return `Запит ${lastRequest.code}\n\n${lines.join('\n')}`;
}

function initSuccessActions() {
  const modal = document.getElementById('modal-request-success');
  if (!modal || modal.dataset.ready) return;
  modal.dataset.ready = '1';

  modal.querySelector('[data-success-print]')?.addEventListener('click', () => {
    document.body.classList.add('is-printing-request');
    const done = () => {
      document.body.classList.remove('is-printing-request');
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1000);
  });

  modal.querySelector('[data-success-mail]')?.addEventListener('click', () => {
    const to = lastRequest?.data?.email || '';
    const subject = `Запит РЕДМЕД ${lastRequest?.code || ''}`.trim();
    window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(mailBody())}`;
  });

}

// ---------- Відправка ----------
function setLoading(btn, on) {
  if (!btn) return;
  btn.classList.toggle('is-loading', on);
  btn.disabled = on;
  btn.setAttribute('aria-busy', String(on));
}

function onSubmit(e) {
  const form = e.currentTarget;
  e.preventDefault();
  if (form.dataset.sending) return;
  if (!validateForm(form)) return;

  const data = collect(form);
  const btn = form.querySelector('[type="submit"]');
  form.dataset.sending = '1';
  setLoading(btn, true);

  setTimeout(() => {
    const code = requestCode();
    console.info('[request-form] submit', form.dataset.requestForm || '', { code, ...data });
    lastRequest = { form, data, code };
    const customId = form.dataset.successModal;
    const successId = customId || 'request-success';
    const successModal = document.getElementById(successId.startsWith('modal-') ? successId : `modal-${successId}`);
    if (!customId) renderSuccess(form, data, code);
    else successModal?.querySelectorAll('[data-copy]').forEach((c) => {
      c.dataset.copy = code;
      const span = c.querySelector('span');
      if (span) span.textContent = code;
    });
    setLoading(btn, false);
    delete form.dataset.sending;
    document.dispatchEvent(new CustomEvent('request:sent', { detail: { form, code, data } }));
    resetForm(form);
    form.dispatchEvent(new CustomEvent('request:success', { bubbles: true, detail: { code, data } }));
    if (successModal) openModal(successId, document.activeElement);
  }, SUBMIT_DELAY);
}

function initForm(form) {
  if (form.dataset.requestReady) return;
  form.dataset.requestReady = '1';
  form.noValidate = true;

  inputs(form).forEach((input) => {
    // blur: перевіряємо поле, якщо в ньому щось вводили або воно вже з помилкою
    input.addEventListener('blur', () => {
      if (input.dataset.dirty || fieldOf(input).classList.contains('is-error')) validateInput(input);
    });
    input.addEventListener('input', () => {
      input.dataset.dirty = '1';
      if (fieldOf(input).classList.contains('is-error')) validateInput(input);
    });
  });

  // Повторна перевірка групи чипів після кліку (кіт перемикає стан у своєму обробнику)
  chipGroups(form).forEach((group) => {
    group.addEventListener('click', (e) => {
      if (e.target.closest('[data-chip]') && group.classList.contains('is-error')) {
        setTimeout(() => validateChips(group));
      }
    });
  });

  // Доступні назви для кнопок месенджерів (підпис прихований, поки кнопка не обрана)
  form.querySelectorAll('[data-messenger]').forEach((b) => {
    const label = b.querySelector('.btn-messenger__label')?.textContent.trim();
    if (label && !b.hasAttribute('aria-label')) b.setAttribute('aria-label', label);
  });

  form.addEventListener('submit', onSubmit);
}

export default function init() {
  document.querySelectorAll('form[data-request-form]').forEach(initForm);
  initSuccessActions();

  // Після закриття поп-апу без відправки — прибираємо підсвітку помилок
  document.getElementById('modal-request')?.addEventListener('modal:close', (e) => {
    e.currentTarget.querySelectorAll('.is-error').forEach((el) => el.classList.remove('is-error'));
  });
}
