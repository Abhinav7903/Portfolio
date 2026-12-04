/**
 * Magic layer — effects on top of script.js.
 * Load it AFTER script.js (both with `defer`).
 */
'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const make = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Scroll progress + timeline drawing ── */
  const bar = make('div', 'fx-progress');
  document.body.append(bar);
  const timeline = $('.timeline-wrap');

  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    if (timeline && !calm) {
      const r = timeline.getBoundingClientRect();
      const drawn = Math.max(0, Math.min(1, (innerHeight * 0.75 - r.top) / r.height));
      timeline.style.setProperty('--fx-draw', drawn.toFixed(3));
    }
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ── Hero grid spotlight ── */
  const hero = $('#hero');
  if (hero) {
    hero.prepend(make('div', 'fx-grid'), make('div', 'fx-grid-lit'));
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--hx', `${e.clientX - r.left}px`);
      hero.style.setProperty('--hy', `${e.clientY - r.top}px`);
    });
  }

  /* ── Blade slash on the name: on load, and again on click ── */
  const grad = $('.hero-name .grad');
  if (grad && !calm) {
    const wrap = make('span', 'fx-name');
    grad.replaceWith(wrap);
    wrap.append(grad);
    const slash = () => {
      wrap.classList.remove('fx-slash');
      void wrap.offsetWidth; // restart the animation
      wrap.classList.add('fx-slash');
    };
    setTimeout(slash, 600);
    wrap.addEventListener('click', slash);
  }

  /* ── Border beam ── */
  ['.hero-terminal', '#experience .tl-card'].forEach((sel) => {
    const host = $(sel);
    if (!host) return;
    host.classList.add('fx-beam');
    host.append(make('span', 'fx-beam-line'));
  });

  /* ── Spotlight cards (delegated, so GitHub cards work too) ── */
  const CARDS = '.skill-cat, .tl-card, .proj-card, .ci-link, .music-now, .music-recent, .contact-form-wrap';
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const card = e.target.closest?.(CARDS);
    if (!card) return;
    if (!card.querySelector(':scope > .fx-spot')) {
      card.classList.add('fx-card');
      card.append(make('span', 'fx-spot'));
    }
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });

  /* ── Whole project card is clickable ── */
  $('#proj-grid')?.addEventListener('click', (e) => {
    if (e.target.closest('a')) return;
    e.target.closest('.proj-card')?.querySelector('a.pc-act')?.click();
  });

  /* ── Hero stats count up ── */
  if (!calm) {
    $$('.hs-num').forEach((el) => {
      const [, num, suffix] = el.textContent.trim().match(/^(\d+)(.*)$/) || [];
      if (!num) return;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - start) / 1400);
        el.textContent = Math.round(Number(num) * (1 - (1 - p) ** 3)) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  /* ── Sliding nav pill ── */
  const list = $('.header .nav-list');
  if (list) {
    const pill = make('li', 'fx-pill');
    pill.setAttribute('aria-hidden', 'true');
    list.append(pill);
    let hovered = null;
    const place = () => {
      const link = hovered || list.querySelector('.active-link');
      pill.style.opacity = link ? '1' : '0';
      if (!link) return;
      pill.style.width = `${link.offsetWidth}px`;
      pill.style.height = `${link.offsetHeight}px`;
      const x = link.getBoundingClientRect().left - list.getBoundingClientRect().left;
      pill.style.transform = `translate(${x}px, ${(list.offsetHeight - link.offsetHeight) / 2}px)`;
    };
    list.querySelectorAll('.nav-link').forEach((a) => {
      a.addEventListener('pointerenter', () => { hovered = a; place(); });
      new MutationObserver(place).observe(a, { attributes: true, attributeFilter: ['class'] });
    });
    list.addEventListener('pointerleave', () => { hovered = null; place(); });
    addEventListener('resize', place);
    document.fonts?.ready.then(place);
    place();
  }

  /* ── Terminal: run "whoami" on arrival, plus tappable commands ── */
  const terminal = $('.hero-terminal');
  const run = window.runTerminalCommand;
  if (terminal && run) {
    let touched = false;
    const chips = make('div', 'fx-chips');
    ['whoami', 'stack', 'experience', 'projects', 'help', 'clear'].forEach((cmd) => {
      const b = make('button', 'fx-chip');
      b.type = 'button';
      b.textContent = cmd;
      b.addEventListener('click', () => { touched = true; run(cmd); });
      chips.append(b);
    });
    terminal.append(chips);

    const stop = () => { touched = true; };
    document.addEventListener('keydown', stop, { once: true });
    terminal.addEventListener('pointerdown', stop, { once: true });
    setTimeout(() => { if (!touched) run('whoami'); }, 1500);
  }

  /* ── Theme switch with circular reveal ── */
  const themeBtn = $('#theme-btn');
  if (themeBtn && document.startViewTransition && !calm) {
    let passThrough = false;
    document.addEventListener('click', (e) => {
      if (passThrough || !e.target.closest('#theme-btn')) return;
      e.stopPropagation();
      const r = themeBtn.getBoundingClientRect();
      const root = document.documentElement;
      root.style.setProperty('--tx', `${r.left + r.width / 2}px`);
      root.style.setProperty('--ty', `${r.top + r.height / 2}px`);
      root.classList.add('fx-theming');
      document.startViewTransition(() => {
        passThrough = true;
        themeBtn.click();
        passThrough = false;
      }).finished.finally(() => root.classList.remove('fx-theming'));
    }, true);
  }

  /* ── Command palette (Ctrl/⌘ + K) ── */
  const goTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  const openUrl = (url) => window.open(url, '_blank', 'noopener,noreferrer');

  const commands = [
    ...[['hero', 'Home', 'house'], ['about', 'About', 'user'], ['skills', 'Skills', 'screwdriver-wrench'],
      ['experience', 'Experience', 'timeline'], ['projects', 'Projects', 'cube'], ['music', 'Music', 'music'],
      ['contact', 'Contact', 'paper-plane']]
      .map(([id, name, icon]) => ({ label: `Go to ${name}`, icon: `fas fa-${icon}`, run: () => goTo(id) })),
    { label: 'Open resume', icon: 'fas fa-file-arrow-down', run: () => openUrl('asset/Abhinav.pdf') },
    { label: 'Copy email address', icon: 'fas fa-copy', run: () => $('#copy-email-btn')?.click() },
    { label: 'Open GitHub', icon: 'fab fa-github', run: () => openUrl('https://github.com/Abhinav7903') },
    { label: 'Open LinkedIn', icon: 'fab fa-linkedin-in', run: () => openUrl('https://www.linkedin.com/in/abhinav-ashish-8328bb1b5') },
    { label: 'Book a call', icon: 'fas fa-calendar-days', run: () => openUrl('https://calendly.com/abhinavashish') },
    { label: 'Switch light / dark theme', icon: 'fas fa-circle-half-stroke', run: () => themeBtn?.click() },
  ];

  const dialog = make('dialog', 'fx-palette');
  dialog.setAttribute('aria-label', 'Command menu');
  dialog.innerHTML = `
    <input type="text" role="combobox" aria-expanded="true" aria-controls="fx-list"
           aria-label="Search commands" placeholder="Jump to a section or action" autocomplete="off">
    <ul id="fx-list" role="listbox"></ul>`;
  document.body.append(dialog);
  const input = dialog.querySelector('input');
  const results = dialog.querySelector('ul');
  let shown = [];
  let index = 0;

  const select = (i) => {
    index = (i + shown.length) % (shown.length || 1);
    [...results.children].forEach((li, n) => li.setAttribute('aria-selected', n === index));
    const li = results.children[index];
    if (li) {
      input.setAttribute('aria-activedescendant', li.id);
      li.scrollIntoView({ block: 'nearest' });
    }
  };

  const choose = (cmd) => {
    if (!cmd) return;
    dialog.close();
    cmd.run();
  };

  const draw = () => {
    const q = input.value.trim().toLowerCase();
    shown = commands.filter((c) => c.label.toLowerCase().includes(q));
    results.replaceChildren(...shown.map((c, i) => {
      const li = make('li', '');
      li.id = `fx-opt-${i}`;
      li.setAttribute('role', 'option');
      li.innerHTML = `<i class="${c.icon}" aria-hidden="true"></i>${c.label}`;
      li.addEventListener('pointermove', () => select(i));
      li.addEventListener('click', () => choose(c));
      return li;
    }));
    if (!shown.length) {
      const li = make('li', 'fx-none');
      li.textContent = 'No match. Try "projects" or "resume".';
      results.append(li);
    }
    select(0);
  };

  const openPalette = () => {
    if (dialog.open || $('.music-modal.open')) return;
    input.value = '';
    draw();
    dialog.showModal();
  };

  input.addEventListener('input', draw);
  input.addEventListener('keydown', (e) => {
    e.stopPropagation(); // keep keys away from the hero terminal
    if (e.key === 'ArrowDown') { e.preventDefault(); select(index + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); select(index - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(shown[index]); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); dialog.close(); }
  });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
  });

  const kbtn = make('button', 'fx-kbtn');
  kbtn.type = 'button';
  kbtn.setAttribute('aria-label', 'Open command menu');
  kbtn.innerHTML = `<i class="fas fa-magnifying-glass" aria-hidden="true"></i>${/Mac/.test(navigator.platform) ? '⌘K' : 'Ctrl K'}`;
  kbtn.addEventListener('click', openPalette);
  $('.nav-actions')?.prepend(kbtn);
});
