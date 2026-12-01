// =====================================================
// product2 — картка товару: повноекранний перегляд фото/відео, віджет «Звʼязатися з фахівцем»,
// друк пам’ятки (таб «Підтримка»). Виконується на всіх сторінках — перевіряємо наявність елементів.
// =====================================================
import { openModal, closeModal } from '../kit/modals.js';

const MOBILE = '(max-width: 767px)';

const fmt = (s) => {
  if (!Number.isFinite(s)) return '0:00';
  s = Math.floor(s);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};

// ---------- Viewer ----------
function initViewer() {
  const modal = document.querySelector('[data-p2-viewer]');
  if (!modal) return;

  const $ = (s) => modal.querySelector(s);
  const titleEl = $('[data-viewer-title]');
  const stage = $('[data-viewer-stage]');
  const img = $('[data-viewer-img]');
  const videoBox = $('[data-viewer-video]');
  const video = $('[data-viewer-video-el]');
  const thumbs = $('[data-viewer-thumbs]');
  const counter = $('[data-viewer-counter]');
  const playTpl = modal.querySelector('template[data-viewer-play-icon]');
  const timeEl = $('[data-player-time]');
  const progress = $('[data-player-progress]');
  const toggleBtn = $('[data-player-toggle]');
  const muteBtn = $('[data-player-mute]');

  let items = [];
  let index = 0;

  const outside = (el) => !modal.contains(el);

  function collect() {
    const list = [];
    const seen = new Set();
    let sources = [...document.querySelectorAll('[data-gallery-src]')].filter(outside);
    if (!sources.length) sources = [...document.querySelectorAll('[data-gallery-open]')].filter(outside); // fallback: img у тригері
    sources.forEach((el) => {
      const src = el.dataset.gallerySrc || el.querySelector('img')?.getAttribute('src');
      if (!src || seen.has(src)) return;
      seen.add(src);
      const alt = el.querySelector('img')?.getAttribute('alt') || '';
      list.push({ type: 'image', src, thumb: src, alt });
    });
    document.querySelectorAll('[data-video-open]').forEach((el) => {
      if (!outside(el)) return;
      const poster = el.dataset.videoPoster || el.querySelector('img')?.getAttribute('src') || '';
      list.push({ type: 'video', src: el.dataset.videoSrc || '', poster, thumb: poster, trigger: el });
    });
    return list;
  }

  function title(trigger) {
    return (
      trigger?.dataset.viewerTitle ||
      trigger?.closest('[data-product-title]')?.dataset.productTitle ||
      document.querySelector('[data-product-page]')?.dataset.productTitle ||
      document.querySelector('h1')?.textContent.trim() ||
      'Перегляд'
    );
  }

  function buildThumbs() {
    thumbs.innerHTML = '';
    items.forEach((it, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gallery-thumb p2-viewer__thumb' + (it.type === 'video' ? ' p2-viewer__thumb--video' : '');
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', it.type === 'video' ? 'Відео' : `Фото ${i + 1}`);
      b.dataset.index = i;
      const im = document.createElement('img');
      im.src = it.thumb;
      im.alt = '';
      im.width = 80;
      im.height = 80;
      b.appendChild(im);
      if (it.type === 'video' && playTpl) {
        const s = document.createElement('span');
        s.className = 'p2-viewer__thumb-play';
        s.setAttribute('aria-hidden', 'true');
        s.innerHTML = playTpl.innerHTML;
        b.appendChild(s);
      }
      thumbs.appendChild(b);
    });
  }

  function stopVideo() {
    if (!video.paused) video.pause();
  }

  function show(i) {
    if (!items.length) return;
    index = (i + items.length) % items.length;
    const it = items[index];
    stopVideo();
    modal.classList.toggle('is-video', it.type === 'video');
    if (it.type === 'video') {
      img.hidden = true;
      videoBox.hidden = false;
      if (video.dataset.src !== it.src) {
        video.dataset.src = it.src;
        if (it.src) video.src = it.src;
        else video.removeAttribute('src');
        video.poster = it.poster;
        video.load();
      }
      syncPlayer();
    } else {
      videoBox.hidden = true;
      img.hidden = false;
      img.src = it.src;
      img.alt = it.alt || `${titleEl.textContent} — фото ${index + 1}`;
    }
    counter.textContent = `${index + 1} / ${items.length}`;
    thumbs.querySelectorAll('.p2-viewer__thumb').forEach((t, k) => {
      const on = k === index;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      if (on) t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    });
    const single = items.length < 2;
    modal.querySelectorAll('[data-viewer-prev], [data-viewer-next]').forEach((b) => (b.hidden = single));
  }

  function open(i, trigger) {
    items = collect();
    if (!items.length) return;
    titleEl.textContent = title(trigger);
    buildThumbs();
    openModal('viewer', trigger);
    show(i);
  }

  // ---------- Плеєр ----------
  function syncPlayer() {
    const playing = !video.paused && !video.ended;
    modal.classList.toggle('is-playing', playing);
    toggleBtn.setAttribute('aria-label', playing ? 'Пауза' : 'Відтворити');
    timeEl.textContent = `${fmt(video.currentTime)} / ${fmt(video.duration)}`;
    const p = video.duration ? (video.currentTime / video.duration) * 1000 : 0;
    progress.value = p;
    progress.style.setProperty('--p', `${p / 10}%`);
  }
  function togglePlay() {
    if (!video.getAttribute('src')) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }
  ['play', 'pause', 'timeupdate', 'loadedmetadata', 'ended'].forEach((e) => video.addEventListener(e, syncPlayer));
  progress.addEventListener('input', () => {
    if (video.duration) video.currentTime = (progress.value / 1000) * video.duration;
  });
  video.addEventListener('click', togglePlay);
  modal.querySelectorAll('[data-player-toggle], [data-player-toggle-big]').forEach((b) => b.addEventListener('click', togglePlay));
  muteBtn.addEventListener('click', () => {
    video.muted = !video.muted;
    muteBtn.setAttribute('aria-pressed', String(video.muted));
    muteBtn.classList.toggle('is-active', video.muted);
  });
  $('[data-player-fullscreen]').addEventListener('click', () => {
    const el = videoBox;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    else video.webkitEnterFullscreen?.();
  });

  // ---------- Події ----------
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-gallery-open]');
    if (g && outside(g)) {
      e.preventDefault();
      const all = collect();
      const src = g.dataset.gallerySrc;
      let i = parseInt(g.dataset.galleryOpen, 10) || 0;
      if (src) {
        const k = all.findIndex((it) => it.src === src);
        if (k >= 0) i = k;
      }
      open(i, g);
      return;
    }
    const v = e.target.closest('[data-video-open]');
    if (v && outside(v)) {
      e.preventDefault();
      const all = collect();
      const k = all.findIndex((it) => it.trigger === v);
      open(k < 0 ? 0 : k, v);
    }
  });

  modal.addEventListener('click', (e) => {
    if (e.target.closest('[data-viewer-prev]')) show(index - 1);
    else if (e.target.closest('[data-viewer-next]')) show(index + 1);
    else {
      const t = e.target.closest('.p2-viewer__thumb');
      if (t) show(+t.dataset.index);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('is-open')) return;
    if (e.target.matches('input[type="range"]')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
    else if (e.key === ' ' && items[index]?.type === 'video' && !e.target.closest('button')) { e.preventDefault(); togglePlay(); }
  });

  // Свайп
  let x0 = null;
  let y0 = null;
  stage.addEventListener('touchstart', (e) => {
    if (e.target.closest('.p2-player')) return;
    x0 = e.touches[0].clientX;
    y0 = e.touches[0].clientY;
  }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    const dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
  }, { passive: true });

  modal.addEventListener('modal:close', () => {
    stopVideo();
    if (document.fullscreenElement) document.exitFullscreen?.();
  });
}

// ---------- «Звʼязатися з фахівцем» ----------
function initSpecialist() {
  const root = document.querySelector('[data-p2-specialist]');
  if (!root) return;
  const btn = root.querySelector('[data-p2-specialist-toggle]');
  const panel = root.querySelector('[data-p2-specialist-panel]');
  const mq = window.matchMedia(MOBILE);

  const setOpen = (open) => {
    panel.hidden = !open;
    const card = panel.querySelector('.card-specialist');
    if (card) card.hidden = false;
    root.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    if (open) panel.querySelector('a, button')?.focus({ preventScroll: true });
  };

  btn.addEventListener('click', () => {
    if (mq.matches) {
      openModal('specialist', btn);
      return;
    }
    setOpen(true);
  });

  document.addEventListener('click', (e) => {
    if (!root.classList.contains('is-open')) return;
    if (e.target.closest('[data-specialist-close]') && root.contains(e.target)) {
      setOpen(false);
      btn.focus({ preventScroll: true });
    } else if (!root.contains(e.target)) {
      setOpen(false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('is-open')) {
      setOpen(false);
      btn.focus({ preventScroll: true });
    }
  });
  mq.addEventListener?.('change', () => {
    setOpen(false);
    if (!mq.matches && document.getElementById('modal-specialist')?.classList.contains('is-open')) closeModal();
  });
}

// ---------- Друк пам’ятки ----------
function initPrint() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-p2-print]');
    if (!b) return;
    const memo = b.closest('[data-p2-memo]');
    if (!memo) return;
    memo.classList.add('is-print');
    document.documentElement.classList.add('p2-printing');
    const done = () => {
      memo.classList.remove('is-print');
      document.documentElement.classList.remove('p2-printing');
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1000);
  });
}

export default function init() {
  initViewer();
  initSpecialist();
  initPrint();
}
