/** Night Watch theme toggle and background scene. Load after magic.js (with `defer`). */
'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } },
  };

  /* Wording used only in night mode */
  const COPY = [
    ['.hero-eyebrow', 'The city sleeps. The servers don’t.'],
    ['#about .sh-tag', 'After Dark'],
    ['#skills .sh-tag', 'Night Shift Gear'],
    ['#skills .sh-sub', 'What I carry into complex systems'],
    ['#experience .sh-tag', 'Night Patrols'],
    ['#experience .sh-sub', 'Long nights and hardcore engineering'],
    ['#projects .sh-tag', 'Case Files'],
    ['#projects .sh-title', 'Cases Closed'],
    ['#projects .sh-sub', 'Evidence from the build log'],
    ['#music .sh-tag', 'Midnight Frequency'],
    ['#contact .sh-tag', 'Open a Case'],
    ['#contact .sh-title', 'Production on fire at 2 AM? Call it in.'],
    ['#contact .sh-sub', 'If your project is serious, we should talk.'],
  ].map(([sel, night]) => {
    const el = document.querySelector(sel);
    return el && { el, night, day: el.innerHTML };
  }).filter(Boolean);

  /* Scene */
  const scene = document.createElement('div');
  scene.className = 'night-scene';
  scene.setAttribute('aria-hidden', 'true');
  scene.innerHTML = '<div class="night-beam one"></div><div class="night-beam two"></div><canvas></canvas>' +
    '<div class="night-titan" aria-hidden="true"><svg viewBox="0 0 200 260" fill="currentColor">' +
    '<path d="M78 14c-9 4-13 13-11 22-7 0-13 5-15 12l-9 39c-2 8 2 14 9 16l17 5-7 31-15 77c-2 10 5 17 15 17 8 0 13-5 15-13l13-54 5 54c1 9 7 14 15 14 10 0 16-7 14-17l-15-78-7-31 18-5c8-2 11-8 9-16l-9-39c-2-7-8-12-15-12 2-9-2-18-11-22-5-3-11-3-16 0z" />' +
    '<circle class="titan-eye" cx="88" cy="34" r="3.2" fill="#f5c518" opacity="0.8"/>' +
    '</svg></div>';
  document.body.prepend(scene);
  const canvas = scene.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  /* Skyline is painted once per resize into an offscreen canvas, then blitted each frame. */
  const city = document.createElement('canvas');
  const cityCtx = city.getContext('2d');
  let w = 0, h = 0, dpr = 1, drops = [], towers = [], frame = 0;

  const build = () => {
    /* clientWidth/Height exclude the scrollbar, unlike innerWidth/Height. */
    w = canvas.clientWidth || innerWidth;
    h = canvas.clientHeight || innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = city.width = Math.round(w * dpr);
    canvas.height = city.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cityCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    towers = [];
    for (let x = 0; x < w;) {
      const tw = 40 + Math.random() * 70;
      const th = h * (0.08 + Math.random() * 0.22);
      const lights = [];
      for (let wx = 8; wx < tw - 10; wx += 12) {
        for (let wy = 12; wy < th - 8; wy += 16) {
          if (Math.random() < 0.1) lights.push([x + wx, h - th + wy]);
        }
      }
      towers.push({ x, tw, th, lights, spire: Math.random() < 0.3 });
      x += tw + 2;
    }

    cityCtx.clearRect(0, 0, w, h);
    towers.forEach((t) => {
      cityCtx.fillStyle = '#0a0e16';
      cityCtx.fillRect(t.x, h - t.th, t.tw, t.th);
      if (t.spire) cityCtx.fillRect(t.x + t.tw / 2 - 2, h - t.th - 28, 4, 28);
      cityCtx.fillStyle = 'rgba(245, 197, 24, 0.45)';
      t.lights.forEach(([x, y]) => cityCtx.fillRect(x, y, 4, 6));
    });

    drops = Array.from({ length: Math.min(160, w / 9) }, () => ({
      x: Math.random() * w, y: Math.random() * h, v: 7 + Math.random() * 6,
    }));
  };

  const paint = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(city, 0, 0, w, h);
    if (calm) return;
    ctx.strokeStyle = 'rgba(170, 195, 235, 0.22)';
    ctx.beginPath();
    drops.forEach((d) => {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 2, d.y + 14);
      d.y += d.v;
      d.x -= d.v * 0.14;
      if (d.y > h) { d.y = -14; d.x = Math.random() * (w + 100); }
    });
    ctx.stroke();
  };

  const loop = () => { paint(); frame = requestAnimationFrame(loop); };
  const start = () => { cancelAnimationFrame(frame); build(); if (calm) paint(); else loop(); };

  /* Toggle */
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'night-btn';
  btn.title = 'Night Watch mode';
  btn.setAttribute('aria-label', 'Night Watch mode');
  btn.innerHTML = '<i class="fas fa-mask" aria-hidden="true"></i>';
  const themeBtn = document.querySelector('#theme-btn');
  themeBtn?.before(btn);

  /* Keep the light/dark icon truthful while night mode forces the dark theme. */
  const themeIcon = document.querySelector('#theme-icon');
  const syncThemeIcon = () => {
    if (themeIcon) themeIcon.className = root.getAttribute('data-theme') === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  };

  /* ── Rare titan sighting (night mode only, easy to miss) ── */
  const titan = scene.querySelector('.night-titan');
  let titanTimer = 0;
  const scheduleTitan = () => {
    clearTimeout(titanTimer);
    if (!root.hasAttribute('data-night') || calm) return;
    titanTimer = setTimeout(() => {
      if (!root.hasAttribute('data-night')) return;
      titan.classList.remove('passing', 'eyeing');
      void titan.offsetWidth;
      titan.classList.add('passing');
      setTimeout(() => titan.classList.add('eyeing'), 9000);
      setTimeout(() => titan.classList.remove('passing', 'eyeing'), 19500);
      scheduleTitan();
    }, 45000 + Math.random() * 90000);
  };

  const setNight = (on) => {
    if (on) root.setAttribute('data-night', 'on');
    else root.removeAttribute('data-night');
    root.setAttribute('data-theme', on ? 'dark' : (store.get('pf-theme') || 'dark'));
    syncThemeIcon();
    btn.setAttribute('aria-pressed', String(on));
    COPY.forEach((c) => { c.el.innerHTML = on ? c.night : c.day; });
    cancelAnimationFrame(frame);
    if (on) start();
    scheduleTitan();
    store.set('pf-night', on ? 'on' : 'off');
  };

  btn.addEventListener('click', () => setNight(!root.hasAttribute('data-night')));

  /* The light/dark button leaves night mode, returning to the theme that was active before. */
  if (themeBtn) {
    themeBtn.addEventListener('click', (e) => {
      if (!root.hasAttribute('data-night')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setNight(false);
    }, true);
  }

  let resizeTimer = 0;
  addEventListener('resize', () => {
    if (!root.hasAttribute('data-night')) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(start, 150);
  });

  setNight(store.get('pf-night') === 'on');
});
