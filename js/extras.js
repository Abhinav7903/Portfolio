/**
 * Extras — accessibility, PWA, shortcuts, project details, share, "Now" strip.
 * Loads after script.js. Purely additive: nothing here changes the music player.
 */
'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const make = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* blocked */ } },
  };
  const html = document.documentElement;

  /* ── Respect the OS theme until the visitor picks one ── */
  const themeBtn = $('#theme-btn');
  const themeIcon = $('#theme-icon');
  const syncThemeIcon = () => {
    if (themeIcon) themeIcon.className = html.getAttribute('data-theme') === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  };
  const savedTheme = store.get('pf-theme');
  if (!savedTheme) {
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    html.setAttribute('data-theme', dark ? 'dark' : 'light');
    syncThemeIcon();
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener?.('change', (e) => {
      if (store.get('pf-theme')) return;
      html.setAttribute('data-theme', e.matches ? 'dark' : 'light');
      syncThemeIcon();
    });
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', () => setTimeout(syncThemeIcon, 0));
  }

  /* ── Dynamic stats ── */
  const CAREER_START = new Date('2024-07-01T00:00:00+05:30');
  const years = Math.max(1, Math.floor((Date.now() - CAREER_START) / (365.25 * 24 * 3600 * 1000)));
  const yearsEl = $('#stat-years');
  if (yearsEl) yearsEl.textContent = `${years}+`;

  const yearEl = $('#copy-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const nowClock = $('#now-clock');
  const tickClock = () => {
    if (!nowClock) return;
    nowClock.textContent = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit',
      hour12: false, hourCycle: 'h23',
    }).format(new Date()) + ' IST';
  };
  tickClock();
  setInterval(tickClock, 30000);

  /* ── Toasts ── */
  let toastStack = $('.toast-stack');
  if (!toastStack) {
    toastStack = make('div', 'toast-stack');
    toastStack.setAttribute('aria-live', 'polite');
    document.body.append(toastStack);
  }
  const toast = (msg) => {
    const t = make('div', 'toast');
    t.textContent = msg;
    toastStack.append(t);
    setTimeout(() => t.classList.add('out'), 2400);
    setTimeout(() => t.remove(), 2750);
  };
  window.pfToast = toast;

  /* ── Share links ── */
  const copy = (text) => navigator.clipboard?.writeText(text).catch(() => {});
  const share = async (title, url) => {
    if (navigator.share) {
      try { await navigator.share({ title, url }); return; } catch { /* dismissed */ }
    }
    await copy(url);
    toast('Link copied');
  };

  /* ═══ PROJECT DETAILS ═══ */
  /* Everything shown here comes from the card itself: the GitHub repo
     description, language, stars, and links already rendered on the page.
     Nothing is written by hand, so nothing here can be wrong. */
  const STUDIES = {};
  const caseOverlay = make('div', 'case-overlay');
  caseOverlay.innerHTML = `
    <div class="case-panel" role="dialog" aria-modal="true" aria-labelledby="case-title" tabindex="-1">
      <button class="case-close" type="button" aria-label="Close project details"><i class="fas fa-xmark"></i></button>
      <span class="case-kicker">Project</span>
      <h3 class="case-title" id="case-title"></h3>
      <p class="case-desc"></p>
      <div class="case-meta"></div>
      <div class="case-actions"></div>
    </div>`;
  document.body.append(caseOverlay);
  const casePanel = $('.case-panel', caseOverlay);
  let caseOpener = null;

  const openCase = (slug, opener) => {
    const study = STUDIES[slug];
    if (!study) return;
    caseOpener = opener || null;
    $('.case-title', caseOverlay).textContent = study.title;
    const descEl = $('.case-desc', caseOverlay);
    descEl.textContent = study.desc;
    descEl.hidden = !study.desc.trim();
    const meta = $('.case-meta', caseOverlay);
    meta.innerHTML = '';
    study.tags.filter(Boolean).forEach((tag) => {
      const chip = make('span', 'case-chip');
      chip.textContent = tag;
      meta.append(chip);
    });
    const actions = $('.case-actions', caseOverlay);
    actions.innerHTML = '';
    if (study.repoUrl) {
      const source = document.createElement('a');
      source.className = 'btn btn-primary';
      source.href = study.repoUrl;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.innerHTML = 'View source <i class="fab fa-github"></i>';
      actions.append(source);
    }
    if (study.liveUrl) {
      const demo = document.createElement('a');
      demo.className = 'btn btn-ghost';
      demo.href = study.liveUrl;
      demo.target = '_blank';
      demo.rel = 'noopener noreferrer';
      demo.innerHTML = '<i class="fas fa-arrow-up-right-from-square"></i> Live demo';
      actions.append(demo);
    }
    const shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'btn btn-ghost';
    shareBtn.innerHTML = '<i class="fas fa-copy"></i> Copy link';
    shareBtn.addEventListener('click', () => share(study.title, `${location.origin}${location.pathname}#projects`));
    actions.append(shareBtn);
    caseOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => casePanel.focus(), 50);
  };
  const closeCase = () => {
    caseOverlay.classList.remove('open');
    document.body.style.overflow = '';
    caseOpener?.focus?.();
  };
  $('.case-close', caseOverlay).addEventListener('click', closeCase);
  caseOverlay.addEventListener('click', (e) => { if (e.target === caseOverlay) closeCase(); });

  /* Cards get a details affordance; the data is read from what is on screen. */
  const slugFor = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const decorateCards = () => {
    $$('.proj-card').forEach((card) => {
      if (card.dataset.caseBound) return;
      const title = $('.pc-title', card)?.textContent.trim() || '';
      if (!title) return;
      const slug = slugFor(title);
      STUDIES[slug] = {
        title,
        desc: $('.pc-desc', card)?.textContent.trim() || '',
        tags: [$('.pc-tag', card)?.textContent.trim(), $('.pc-stars', card)?.textContent.trim()]
          .filter((t) => t && t !== '0'),
        repoUrl: $('.pc-acts a[aria-label="GitHub Repository"]', card)?.href || '',
        liveUrl: $('.pc-acts a[aria-label="Live Demo"]', card)?.href || '',
      };

      card.dataset.caseBound = '1';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-label', `${title} — project details`);

      const shareWrap = $('.pc-foot', card);
      if (shareWrap && !$('.pc-share', shareWrap)) {
        const btn = make('button', 'pc-share');
        btn.type = 'button';
        btn.innerHTML = '<i class="fas fa-copy"></i> share';
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          share(title, `${location.origin}${location.pathname}#projects`);
        });
        shareWrap.append(btn);
      }
      const open = () => openCase(slug, card);
      card.addEventListener('click', (e) => {
        if (e.target.closest('a, button')) return;
        open();
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
    });
  };
  decorateCards();
  new MutationObserver(decorateCards).observe($('#proj-grid') || document.body, { childList: true, subtree: true });

  /* ═══ KEYBOARD SHORTCUTS ═══ */
  const keysOverlay = make('div', 'keys-overlay');
  keysOverlay.innerHTML = `
    <div class="keys-panel" role="dialog" aria-modal="true" aria-labelledby="keys-title" tabindex="-1">
      <h3 id="keys-title">Keyboard shortcuts</h3>
      <p class="keys-sub">Built for people who live in the terminal.</p>
      <div class="keys-list">
        <div class="keys-row"><span>Command palette</span><span><kbd>Ctrl</kbd><kbd>K</kbd></span></div>
        <div class="keys-row"><span>Shortcuts sheet</span><span><kbd>?</kbd></span></div>
        <div class="keys-row"><span>Focus terminal</span><span><kbd>/</kbd></span></div>
        <div class="keys-row"><span>Terminal history</span><span><kbd>↑</kbd><kbd>↓</kbd></span></div>
        <div class="keys-row"><span>Complete command</span><span><kbd>Tab</kbd></span></div>
        <div class="keys-row"><span>Clear terminal</span><span><kbd>Ctrl</kbd><kbd>L</kbd></span></div>
        <div class="keys-row"><span>Secret word</span><span><kbd>t</kbd><kbd>a</kbd><kbd>t</kbd><kbd>a</kbd><kbd>k</kbd><kbd>a</kbd><kbd>e</kbd></span></div>
        <div class="keys-row"><span>Dismiss overlays</span><span><kbd>Esc</kbd></span></div>
      </div>
      <button class="keys-close" type="button">Close</button>
    </div>`;
  document.body.append(keysOverlay);
  const keysPanel = $('.keys-panel', keysOverlay);
  const openKeys = () => { keysOverlay.classList.add('open'); setTimeout(() => keysPanel.focus(), 30); };
  const closeKeys = () => keysOverlay.classList.remove('open');
  $('.keys-close', keysOverlay).addEventListener('click', closeKeys);
  keysOverlay.addEventListener('click', (e) => { if (e.target === keysOverlay) closeKeys(); });

  /* Dialog focus trap helper */
  const trap = (overlay) => {
    overlay.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const focusable = $$('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])', overlay)
        .filter((el) => el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  };
  trap(caseOverlay);
  trap(keysOverlay);

  /* ═══ TERMINAL FOCUS SHORTCUT ═══ */
  const terminalBody = $('#terminal-body');
  const focusTerminal = () => {
    const input = $('#terminal-mobile-input');
    if (window.matchMedia('(max-width: 768px)').matches && input) input.focus();
    else terminalBody?.focus();
  };
  if (terminalBody && !terminalBody.hasAttribute('tabindex')) terminalBody.tabIndex = 0;

  document.addEventListener('keydown', (e) => {
    const el = document.activeElement;
    const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
    const dialogOpen = $('dialog[open], .music-modal.open, .case-overlay.open, .keys-overlay.open, .egg-overlay.egg-on');

    if (e.key === 'Escape') {
      if (caseOverlay.classList.contains('open')) closeCase();
      if (keysOverlay.classList.contains('open')) closeKeys();
      return;
    }
    if (typing || dialogOpen || e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === '?') {
      const termOurs = document.activeElement === terminalBody;
      if (termOurs) return; /* don't steal a literal ? mid-command */
      e.preventDefault();
      openKeys();
    }
    else if (e.key === '/') { e.preventDefault(); focusTerminal(); }
  });

  /* ═══ GITHUB ACTIVITY (cached, graceful) ═══ */
  const ghStrip = $('#gh-activity');
  if (ghStrip) {
    const KEY = 'pf_gh_activity';
    const TTL = 3600000;
    const render = (text, when, retry) => {
      ghStrip.innerHTML = `<span><span class="gh-dot"></span>${text}${when ? ` · ${when}` : ''}</span>` +
        (retry ? '<button type="button" class="gh-retry">Retry</button>' : '');
      $('.gh-retry', ghStrip)?.addEventListener('click', () => { ghStrip.innerHTML = '<span><span class="gh-dot"></span>Checking GitHub…</span>'; load(true); });
    };
    const ago = (iso) => {
      const s = Math.floor((Date.now() - new Date(iso)) / 1000);
      if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
      if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
      return `${Math.floor(s / 86400)}d ago`;
    };
    const load = async (fresh) => {
      try {
        const cached = JSON.parse(store.get(KEY) || 'null');
        if (!fresh && cached && Date.now() - cached.t < TTL) {
          render(`Last pushed to <a href="${cached.url}" target="_blank" rel="noopener">${cached.name}</a>`, ago(cached.at));
          return;
        }
        const res = await fetch('https://api.github.com/users/Abhinav7903/repos?sort=pushed&per_page=10');
        if (!res.ok) throw new Error(res.status);
        const repos = await res.json();
        const latest = repos.find((r) => !r.fork) || repos[0];
        if (!latest) throw new Error('empty');
        store.set(KEY, JSON.stringify({ t: Date.now(), name: latest.name, at: latest.pushed_at, url: latest.html_url }));
        render(`Last pushed to <a href="${latest.html_url}" target="_blank" rel="noopener">${latest.name}</a>`, ago(latest.pushed_at));
      } catch {
        const cached = JSON.parse(store.get('pf_gh_activity') || 'null');
        if (cached) render(`Cached: <a href="${cached.url}" target="_blank" rel="noopener">${cached.name}</a>`, ago(cached.at));
        else render('GitHub is unreachable right now', '', true);
      }
    };
    /* Only spend a request when it scrolls into view. */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries, obs) => {
        if (entries.some((e) => e.isIntersecting)) { load(false); obs.disconnect(); }
      }, { rootMargin: '80px' }).observe(ghStrip);
    } else load(false);
  }

  /* ═══ PWA ═══ */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* offline shell unavailable */ });
    });
  }
  let deferredPrompt = null;
  const installBtn = $('#install-btn');
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn?.classList.add('show');
  });
  installBtn?.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.classList.remove('show');
  });
  addEventListener('appinstalled', () => { deferredPrompt = null; installBtn?.classList.remove('show'); });
});

/* Console-only banner — for the people who always open devtools. */
try {
  const banner = [
    '%c  ⚔  WINGS OF FREEDOM  ⚔',
    'color:#f5c518;font-weight:900;font-size:14px;letter-spacing:2px',
    '',
    '%cYou found the devtools. Good instincts.',
    'color:#c8d0df',
    '',
    '%cTry the terminal: %cneofetch  ping  deploy  sudo  titan',
    'color:#98a3b8', 'color:#f5c518;font-family:monospace',
    '%cShortcuts: %c?%c  ·  palette: %cCtrl/⌘ K',
    'color:#98a3b8', 'color:#f5c518;font-family:monospace', 'color:#98a3b8', 'color:#f5c518;font-family:monospace',
  ];
  console.log(banner[0], banner[1]);
  console.log(banner[2], banner[3]);
  console.log(banner[4], banner[5], banner[6]);
  console.log(banner[7], banner[8], banner[9], banner[10], banner[11]);
} catch { /* consoles can be strict */ }

/* Five quick clicks on the wordmark = a tiny salute. A single click
   still scrolls home; we take over only once it is clearly a combo. */
document.querySelectorAll('.fv2-wordmark, .nav-logo').forEach((mark) => {
  let clicks = 0, last = 0;
  mark.addEventListener('click', (e) => {
    const now = Date.now();
    clicks = now - last < 900 ? clicks + 1 : 1;
    last = now;
    /* The first click navigates normally; only a combo is intercepted. */
    if (clicks === 1) return;
    e.preventDefault();
    if (clicks === 5) {
      clicks = 0;
      document.dispatchEvent(new CustomEvent('egg:salute'));
      window.pfToast?.('🫡 Dedicate your heart.');
    }
  });
});
