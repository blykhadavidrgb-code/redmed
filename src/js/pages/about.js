// Сторінка «Про компанію»: лічильники цифр у хіро, поява карток таймлайну при прокрутці.
// Виконується на всіх сторінках — нічого не робить, якщо секцій немає.

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function animateCount(el, duration = 1400) {
  const target = parseInt(el.dataset.count, 10);
  if (Number.isNaN(target)) return;
  const start = performance.now();
  const tick = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = String(Math.round(target * eased));
    if (p < 1) requestAnimationFrame(tick);
  };
  el.textContent = '0';
  requestAnimationFrame(tick);
}

function initCounters() {
  const box = document.querySelector('[data-about-stats]');
  if (!box || reduceMotion() || !('IntersectionObserver' in window)) return;
  const nums = box.querySelectorAll('[data-count]');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      nums.forEach((n) => animateCount(n));
      io.disconnect();
    });
  }, { threshold: 0.4 });
  io.observe(box);
}

function initReveal() {
  const section = document.querySelector('.about-timeline');
  if (!section || reduceMotion() || !('IntersectionObserver' in window)) return;
  const items = section.querySelectorAll('[data-about-reveal]');
  section.classList.add('is-reveal-ready');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  items.forEach((it) => io.observe(it));
}

export default function init() {
  if (!document.body.classList.contains('page-about')) return;
  initCounters();
  initReveal();
  // Форма «Підберемо обладнання» перевикористана з головної — позначаємо джерело заявки
  const source = document.querySelector('.home-contact input[name="source"]');
  if (source) source.value = 'Про компанію — «Підберемо обладнання»';
}
