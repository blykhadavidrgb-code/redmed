// JS: contacts (виконується на всіх сторінках — перевіряйте наявність елементів)
// Відправку форм робить src/js/pages/popup.js. Тут — після успіху скидаємо вигляд поля завантаження файлу
// (form.reset() очищує input[type=file], але не підпис кіту [data-upload]).
export default function init() {
  const forms = document.querySelectorAll('.page-contacts form[data-request-form]');
  if (!forms.length) return;
  forms.forEach((form) => {
    form.addEventListener('request:success', () => {
      form.querySelectorAll('[data-upload-input]').forEach((input) => {
        input.value = '';
        input.dispatchEvent(new Event('change'));
      });
    });
  });
}
