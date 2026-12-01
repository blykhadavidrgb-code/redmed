// JS для групи solutions: інтерактивна схема (точки + легенда + підказки), перемикач зон
export default function init() {
  document.querySelectorAll('[data-sol-scheme]').forEach((scheme) => {
    const legendWrap = scheme.nextElementSibling?.matches('.sol-scheme__legend') ? scheme.nextElementSibling : null;
    const points = [...scheme.querySelectorAll('[data-sol-point]')];
    const legends = legendWrap ? [...legendWrap.querySelectorAll('[data-sol-legend]')] : [];

    const activate = (id) => {
      points.forEach((p) => {
        const on = p.dataset.solPoint === id;
        p.classList.toggle('is-active', on);
        p.setAttribute('aria-expanded', String(on));
        const tip = document.getElementById(p.dataset.solPoint);
        if (!tip) return;
        tip.hidden = !on;
        if (on) {
          // підказка праворуч від точки (хвостик ліворуч), по вертикалі по центру
          tip.style.left = `${p.offsetLeft + p.offsetWidth / 2 + 4}px`;
          tip.style.top = `${p.offsetTop - tip.offsetHeight / 2}px`;
        }
      });
      legends.forEach((l) => l.classList.toggle('is-active', l.dataset.solLegend === id));
    };

    points.forEach((p) => p.addEventListener('click', () => {
      activate(p.classList.contains('is-active') ? null : p.dataset.solPoint);
    }));
    legends.forEach((l) => {
      l.addEventListener('click', () => activate(l.dataset.solLegend));
      l.addEventListener('mouseenter', () => points.forEach((p) => p.classList.toggle('is-hover', p.dataset.solPoint === l.dataset.solLegend)));
      l.addEventListener('mouseleave', () => points.forEach((p) => p.classList.remove('is-hover')));
    });
    document.addEventListener('click', (e) => {
      if (!scheme.contains(e.target) && !legendWrap?.contains(e.target)) activate(null);
    });
  });

  document.querySelectorAll('[data-sol-zones]').forEach((wrap) => {
    wrap.addEventListener('click', (e) => {
      const btn = e.target.closest('.sol-zone');
      if (!btn || btn.disabled) return;
      wrap.querySelectorAll('.sol-zone').forEach((z) => z.classList.toggle('is-active', z === btn));
    });
  });
}
