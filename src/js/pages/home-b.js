// JS: home-b — головна: «Про компанію» (поява карток композиції при скролі).
// Слайдери «Чому обирають нас» і «Відгуки» ініціалізує kit/navigation.js ([data-slider]).
export default function init() {
  const stages = document.querySelectorAll('[data-about-stage]');
  if (!stages.length) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return; // без анімації — усе видно одразу

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-inview');
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.25 }
  );

  stages.forEach((stage) => {
    // Якщо блок уже на екрані під час завантаження — не ховаємо його
    const r = stage.getBoundingClientRect();
    const visibleNow = r.top < window.innerHeight * 0.75 && r.bottom > 0;
    stage.classList.add('is-anim');
    if (visibleNow) {
      requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add('is-inview')));
    } else {
      io.observe(stage);
    }
  });
}
