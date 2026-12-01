// JS: home-b — головна: «Про компанію» (поява карток композиції при скролі).
// Слайдери «Чому обирають нас» і «Відгуки» ініціалізує kit/navigation.js ([data-slider]).
export default function init() {
  const stages = [...document.querySelectorAll('[data-about-stage]')];
  if (!stages.length) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return; // без анімації — усе видно одразу

  let pending = stages;
  // Показуємо, щойно верх сцени ввійшов у нижні 85% екрана (або сцену вже проскролили — напр. перехід за якорем)
  const check = () => {
    pending = pending.filter((stage) => {
      if (stage.getBoundingClientRect().top < window.innerHeight * 0.85) {
        stage.classList.add('is-inview');
        return false;
      }
      return true;
    });
    if (!pending.length) {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    }
  };
  let raf = 0;
  const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(check); };

  stages.forEach((stage) => stage.classList.add('is-anim'));
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  // Дати браузеру відмалювати початковий стан, щоб перехід відіграв і для блоку, видимого одразу
  requestAnimationFrame(() => requestAnimationFrame(check));
}
