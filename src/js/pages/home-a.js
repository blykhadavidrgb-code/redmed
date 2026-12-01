// JS: home-a — Головна: автоматичний слайдер логотипів брендів (безкінечна стрічка)
//   [data-marquee] > [data-marquee-track] — набір елементів дублюється, щоб стрічка була безшовною;
//   анімація CSS (translateX -50%), пауза при наведенні / фокусі (див. _hero.scss).
const SPEED = 40; // px/с

function setupMarquee(root) {
  const track = root.querySelector('[data-marquee-track]');
  if (!track) return;
  const originals = Array.from(track.children);
  if (!originals.length) return;

  const cloneSet = () =>
    originals.map((item) => {
      const clone = item.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll('a, button').forEach((el) => el.setAttribute('tabindex', '-1'));
      return clone;
    });

  const build = () => {
    root.classList.remove('is-running');
    track.replaceChildren(...originals);
    const setWidth = track.scrollWidth;
    if (!setWidth) return;
    // Половина стрічки має бути не вужчою за контейнер
    const repeats = Math.max(1, Math.ceil(root.clientWidth / setWidth));
    for (let i = 1; i < repeats; i += 1) track.append(...cloneSet());
    const half = track.scrollWidth;
    track.append(...cloneSet().concat(...Array.from({ length: repeats - 1 }, cloneSet)));
    root.style.setProperty('--marquee-duration', `${(half / SPEED).toFixed(2)}s`);
    root.classList.add('is-running');
  };

  build();
  let lastWidth = root.clientWidth;
  let raf = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (root.clientWidth === lastWidth) return;
      lastWidth = root.clientWidth;
      build();
    });
  });
  // Перебудувати після завантаження зображень (ширина могла змінитися)
  window.addEventListener('load', () => build(), { once: true });
}

export default function init() {
  document.querySelectorAll('[data-marquee]').forEach(setupMarquee);
}
