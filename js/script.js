/**
 * Abhinav Ashish — Portfolio Script
 * Clean, self-contained. No external dependencies.
 */

'use strict';

/* ─── Constants ─── */
const GITHUB_USER = 'Abhinav7903';
const SKIP_REPOS  = new Set(['Abhinav7903', 'Abhinav79031', 'Portfolio']);
const LANG_COLORS = {
  Go: '#00ADD8', JavaScript: '#F7DF1E', TypeScript: '#3178C6',
  Python: '#3776AB', Java: '#ED8B00', HTML: '#E34F26',
  CSS: '#1572B6', Dart: '#0175C2', Shell: '#89E051',
};

/* ─── Utility ─── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const on = (el, ev, fn) => el && el.addEventListener(ev, fn);

/* ─── DOM Ready ─── */
document.addEventListener('DOMContentLoaded', () => {

  /* ═══ THEME ═══ */
  const html  = document.documentElement;
  const tBtn  = $('#theme-btn');
  const tIcon = $('#theme-icon');

  const applyTheme = (t) => {
    html.setAttribute('data-theme', t);
    tIcon.className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    localStorage.setItem('pf-theme', t);
  };

  const savedTheme = localStorage.getItem('pf-theme');
  applyTheme(savedTheme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
  on(tBtn, 'click', () => applyTheme(html.dataset.theme === 'dark' ? 'light' : 'dark'));


  /* ═══ MODE TOGGLE (Classic → Cool) ═══ */
  const modeToggle = $('#mode-toggle');
  const modeOverlay = $('#mode-overlay');
  const modeBar = $('#mode-overlay-bar');
  let modeToggling = false;

  on(modeToggle, 'click', (e) => {
    e.preventDefault();
    if (modeToggling) return;
    modeToggling = true;

    modeToggle.classList.add('toggling');

    // Show overlay
    modeOverlay.classList.add('active');

    // Re-trigger the bar animation
    if (modeBar) {
      modeBar.style.animation = 'none';
      void modeBar.offsetWidth;
      modeBar.style.animation = '';
    }

    // Navigate after animation completes
    setTimeout(() => {
      window.location.href = modeToggle.href;
    }, 1200);
  });


  /* ═══ MOBILE NAV ═══ */
  const ham     = $('#hamburger');
  const navMenu = $('#nav-menu');
  const overlay = $('#nav-overlay');
  const closeB  = $('#close-btn');

  const openNav  = () => { ham.classList.add('open'); navMenu.classList.add('show'); overlay.classList.add('show'); document.body.style.overflow = 'hidden'; };
  const closeNav = () => { ham.classList.remove('open'); navMenu.classList.remove('show'); overlay.classList.remove('show'); document.body.style.overflow = ''; };

  on(ham, 'click', openNav);
  on(closeB, 'click', closeNav);
  on(overlay, 'click', closeNav);
  $$('.nav-link-m').forEach(l => on(l, 'click', closeNav));


  /* ═══ HEADER SCROLL ═══ */
  const header   = $('#header');
  const scrollBtn = $('#scroll-top');

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('scrolled', y > 40);
    scrollBtn.classList.toggle('show', y > 450);
    updateActiveNav(y);
  };

  on(window, 'scroll', onScroll, { passive: true });
  on(scrollBtn, 'click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));


  /* ═══ ACTIVE NAV ═══ */
  const sections = $$('section[id]');

  const updateActiveNav = (scrollY) => {
    const offset = scrollY + 120;
    sections.forEach(s => {
      const top    = s.offsetTop;
      const bottom = top + s.offsetHeight;
      const id     = s.id;
      const link   = $$(`.nav-link[data-section="${id}"]`);
      const active = offset >= top && offset < bottom;
      link.forEach(l => {
        l.classList.toggle('active-link', active);
        if (active) l.setAttribute('aria-current', 'page');
        else l.removeAttribute('aria-current');
      });
    });
  };


  /* ═══ TYPING ═══ */
  const typedEl = $('#typed');
  const phrases = [
    'code as clean as my quarters',
    'scalable backend systems',
    'architectures without a speck of dust',
    'masterpieces in Go',
    'systems that never hesitate',
  ];

  let pi = 0, ci = 0, deleting = false, delay = 80;

  const tick = () => {
    const phrase = phrases[pi];
    typedEl.textContent = deleting
      ? phrase.slice(0, ci - 1)
      : phrase.slice(0, ci + 1);

    if (deleting) { ci--; delay = 38; }
    else          { ci++; delay = 80; }

    if (!deleting && ci === phrase.length) { deleting = true; delay = 2200; }
    else if (deleting && ci === 0)         { deleting = false; pi = (pi + 1) % phrases.length; delay = 400; }

    setTimeout(tick, delay);
  };
  setTimeout(tick, 800);


  /* ═══ SCROLL REVEAL ═══ */
  // Mark items so CSS can start them as "hidden" — done after parse so no flash
  requestAnimationFrame(() => {
    $$('[data-reveal]').forEach(el => {
      el.classList.add('will-reveal');
    });

    const revealObs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          // Small delay so the will-reveal paint has settled
          requestAnimationFrame(() => e.target.classList.add('in-view'));
          revealObs.unobserve(e.target);
        }
      });
    }, { threshold: 0.07, rootMargin: '0px 0px -20px 0px' });

    $$('[data-reveal]').forEach(el => revealObs.observe(el));
  });


  /* ═══ SMOOTH ANCHOR SCROLL ═══ */
  $$('a[href^="#"]').forEach(a => {
    on(a, 'click', (e) => {
      const id = a.getAttribute('href');
      if (id === '#') return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      const navH = parseInt(getComputedStyle(html).getPropertyValue('--nav-h'));
      window.scrollTo({ top: target.offsetTop - navH - 10, behavior: 'smooth' });
    });
  });


  /* ═══ GITHUB PROJECTS ═══ */
  const grid = $('#proj-grid');
  const loading = $('#proj-loading');

  const prevBtn = $('#prevPage');
  const nextBtn = $('#nextPage');
  const pageInfo = $('#pageInfo');

  let reposData = [];
  let filteredRepos = [];
  let currentPage = 1;

  const perPage = 6;

  const FALLBACK_REPOS = [
    {
      name: "TermChat",
      html_url: "https://github.com/Abhinav7903/TermChat",
      homepage: "",
      language: "Go",
      description: "Encrypted terminal chat application built with Go, Telnet, PostgreSQL, Redis and Tailscale.",
      stargazers_count: 5
    },
    {
      name: "Backend-For-Split",
      html_url: "https://github.com/Abhinav7903/Backend-For-Split",
      homepage: "",
      language: "Go",
      description: "Scalable expense splitting REST API engineered with Go, PostgreSQL, Redis, and JWT authentication.",
      stargazers_count: 3
    },
    {
      name: "Pcap-reader-for-bitcoin",
      html_url: "https://github.com/Abhinav7903/Pcap-reader-for-bitcoin",
      homepage: "",
      language: "Go",
      description: "Bitcoin network protocol packet decoder written in Go to parse and inspect blockchain P2P traffic.",
      stargazers_count: 2
    },
    {
      name: "ChatApp",
      html_url: "https://github.com/Abhinav7903/ChatApp",
      homepage: "https://abhinav7903.github.io/ChatApp/",
      language: "JavaScript",
      description: "Real-time chat web application built with React and Firebase.",
      stargazers_count: 2
    },
    {
      name: "VideoChat",
      html_url: "https://github.com/Abhinav7903/VideoChat",
      homepage: "https://abhinav7903.github.io/VideoChat/",
      language: "JavaScript",
      description: "Real-time peer-to-peer video chat web application using WebRTC and JavaScript.",
      stargazers_count: 2
    },
    {
      name: "WeatherApp",
      html_url: "https://github.com/Abhinav7903/WeatherApp",
      homepage: "https://abhinav7903.github.io/WeatherApp/",
      language: "JavaScript",
      description: "Weather web application integrating OpenWeather API with responsive modern UI.",
      stargazers_count: 1
    }
  ];


/* ---------- Language Color ---------- */

function getLangColor(lang){
  return LANG_COLORS[lang] || "#6b7280";
}


/* ---------- Create Project Card ---------- */

function makeCard(repo){

  const card = document.createElement("div");
  card.className = "proj-card";

  const lang = repo.language || "Other";
  const color = getLangColor(lang);

  card.innerHTML = `
  
    <div class="pc-top">

      <div class="pc-icon">
        <i class="fas fa-cube"></i>
      </div>

      <div class="pc-acts">

        <a href="${repo.html_url}" target="_blank" rel="noopener noreferrer" class="pc-act" aria-label="GitHub Repository">
          <i class="fab fa-github"></i>
        </a>

        ${repo.homepage ? `
        <a href="${repo.homepage}" target="_blank" rel="noopener noreferrer" class="pc-act" aria-label="Live Demo">
          <i class="fas fa-arrow-up-right-from-square"></i>
        </a>` : ""}

      </div>

    </div>

    <div class="pc-body">

      <h3 class="pc-title">
        ${repo.name.replace(/[-_]/g," ")}
      </h3>

      ${repo.description ? `<p class="pc-desc">${repo.description}</p>` : ""}

    </div>

    <div class="pc-foot">

      <span class="pc-tag">
        <span class="lang-dot" style="background:${color}"></span>
        ${lang}
      </span>

      <span class="pc-stars">
        <i class="fas fa-star"></i> ${repo.stargazers_count}
      </span>

    </div>

  `;

  return card;

}


/* ---------- Render Projects ---------- */

function renderProjects(){

  const totalPages = Math.max(1, Math.ceil(filteredRepos.length / perPage));

  /* prevent overflow page */
  if(currentPage > totalPages){
    currentPage = totalPages;
  }

  grid.innerHTML = "";

  const start = (currentPage - 1) * perPage;
  const end = start + perPage;

  const pageRepos = filteredRepos.slice(start, end);

  pageRepos.forEach(repo => {
    grid.appendChild(makeCard(repo));
  });

  pageInfo.textContent = `Page ${currentPage} / ${totalPages}`;

  /* lock buttons properly */
  prevBtn.disabled = currentPage === 1;
  nextBtn.disabled = currentPage >= totalPages;

}


/* ---------- Filters ---------- */
function applyFilter(type){

  currentPage = 1;

  if(type === "all"){
    filteredRepos = reposData;
  }
  else if(type === "other"){
    filteredRepos = reposData.filter(r =>
      r.language !== "Go" &&
      r.language !== "JavaScript"
    );
  }
  else{
    filteredRepos = reposData.filter(r =>
      r.language === type
    );
  }

  renderProjects();

}


/* ---------- Filter Buttons ---------- */
/* Scope to .proj-filter so Prev/Next pagination are never caught */

$$(".proj-filter .f-btn").forEach(btn => {

  btn.addEventListener("click", () => {

    $$(".proj-filter .f-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");

    applyFilter(btn.dataset.filter);

  });

});


/* ---------- Pagination ---------- */

prevBtn.onclick = () => {

  if(currentPage > 1){
    currentPage--;
    renderProjects();
  }

};

nextBtn.onclick = () => {

  const totalPages = Math.ceil(filteredRepos.length / perPage);

  if(currentPage < totalPages){
    currentPage++;
    renderProjects();
  }

};


/* ---------- Load GitHub Repos ---------- */

const CACHE_KEY = 'pf_gh_repos';
const CACHE_TTL = 3600000; // 1 hour

function applyRepos(repos) {
  reposData = repos;
  filteredRepos = repos;
  if (loading) loading.remove();
  renderProjects();
}

async function loadProjects() {
  // 1. Try local cache
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const { timestamp, data } = JSON.parse(cached);
      if (Date.now() - timestamp < CACHE_TTL && Array.isArray(data) && data.length) {
        applyRepos(data);
        return;
      }
    }
  } catch (e) {
    // Ignore cache parsing error
  }

  // 2. Fetch fresh from GitHub API
  try {
    const res = await fetch(
      `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100`
    );

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    let repos = await res.json();
    if (!Array.isArray(repos)) throw new Error("Invalid response format");

    repos = repos.filter(r =>
      !r.fork &&
      !SKIP_REPOS.has(r.name)
    );

    repos.sort((a,b)=>
      new Date(b.updated_at) - new Date(a.updated_at)
    );

    if (repos.length > 0) {
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), data: repos }));
      } catch (e) {}
      applyRepos(repos);
      return;
    }
  } catch(err) {
    console.warn("GitHub API error, using fallback/cached projects:", err);
  }

  // 3. Fallback: use stale cache or hardcoded top projects
  try {
    const stale = localStorage.getItem(CACHE_KEY);
    if (stale) {
      const { data } = JSON.parse(stale);
      if (Array.isArray(data) && data.length) {
        applyRepos(data);
        return;
      }
    }
  } catch (e) {}

  applyRepos(FALLBACK_REPOS);
}

loadProjects();

  /* ═══════════════════════════════════════════════════
     PREMIUM CONTACT — cycling placeholder, magnetic btn,
     confetti burst, animated SVG checkmark modal
  ═══════════════════════════════════════════════════ */

  /* ── 1. Cycling typewriter placeholder on textarea ── */
  const cyclingEl = document.getElementById('placeholder-cycling');
  const cyclingTexts = [
    'Tch. Tell me about your project...',
    "Is your codebase a mess? Let's clean it.",
    "Need an elite Scout for your backend?",
    "Bring me your Colossal problems...",
    "Choose: build it right, or don't build it.",
  ];

  if (cyclingEl) {
    let cIdx = 0, cChar = 0, cDel = false;

    const tickPlaceholder = () => {
      const text = cyclingTexts[cIdx];
      if (!cDel) {
        cyclingEl.textContent = text.slice(0, cChar + 1);
        cChar++;
        if (cChar === text.length) {
          setTimeout(tickPlaceholder, 2600);
          cDel = true;
          return;
        }
      } else {
        cyclingEl.textContent = text.slice(0, cChar - 1);
        cChar--;
        if (cChar === 0) {
          cDel = false;
          cIdx = (cIdx + 1) % cyclingTexts.length;
        }
      }
      setTimeout(tickPlaceholder, cDel ? 32 : 72);
    };
    setTimeout(tickPlaceholder, 1400);
  }


  /* ── 2. Magnetic Send Button ── */
  const magWrap  = document.getElementById('magnetic-wrap');
  const sendBtn  = document.getElementById('submit-btn');

  if (magWrap && sendBtn) {
    let isInside = false;
    magWrap.addEventListener('mouseenter', () => { isInside = true; });
    magWrap.addEventListener('mouseleave', () => {
      isInside = false;
      sendBtn.style.transition = 'transform 0.55s var(--ease-spring), box-shadow 0.3s';
      sendBtn.style.transform  = 'translate(0,0) scale(1)';
      setTimeout(() => { if (!isInside) sendBtn.style.transition = ''; }, 560);
    });
    magWrap.addEventListener('mousemove', (e) => {
      const rect = sendBtn.getBoundingClientRect();
      const cx = rect.left + rect.width  / 2;
      const cy = rect.top  + rect.height / 2;
      const dx = (e.clientX - cx) * 0.40;
      const dy = (e.clientY - cy) * 0.40;
      sendBtn.style.transition = 'transform 0.12s, box-shadow 0.3s';
      sendBtn.style.transform  = `translate(${dx}px, ${dy}px) scale(1.04)`;
    });
  }


  /* ── 3. Confetti burst (canvas-confetti) ── */
  const confettiCanvas = document.getElementById('confetti-canvas');

  function fireConfetti() {
    if (!confettiCanvas || typeof confetti === 'undefined') return;
    const shoot = confetti.create(confettiCanvas, { resize: true, useWorker: false });
    // Centre burst
    shoot({ particleCount: 90, spread: 70, origin: { y: 0.55 },
            colors: ['#c62828','#d4af37','#e65100','#ffffff','#fbbf24'],
            startVelocity: 38, ticks: 200 });
    // Side bursts
    setTimeout(() => {
      shoot({ particleCount: 45, angle: 60, spread: 58,
               origin: { x: 0.1, y: 0.6 }, colors: ['#c62828','#d4af37','#ff6b9d'] });
      shoot({ particleCount: 45, angle: 120, spread: 58,
               origin: { x: 0.9, y: 0.6 }, colors: ['#c62828','#d4af37','#ff6b9d'] });
    }, 180);
  }


  /* ── 4. Success Modal ── */
  const successOverlay = document.getElementById('success-overlay');
  const smCloseBtn     = document.getElementById('sm-close-btn');
  const smNameEl       = document.getElementById('sm-name');
  const smBar          = document.getElementById('sm-progress-bar');
  let dismissTimer;

  function showSuccessModal(firstName) {
    if (!successOverlay) return;
    if (smNameEl) smNameEl.textContent = firstName || 'there';
    successOverlay.classList.add('visible');
    if (smBar) {
      smBar.classList.remove('running');
      void smBar.offsetWidth; // force reflow to restart animation
      smBar.classList.add('running');
    }
    dismissTimer = setTimeout(closeSuccessModal, 4500);
  }

  function closeSuccessModal() {
    if (!successOverlay) return;
    successOverlay.classList.remove('visible');
    clearTimeout(dismissTimer);
  }

  if (smCloseBtn) smCloseBtn.addEventListener('click', closeSuccessModal);
  if (successOverlay) successOverlay.addEventListener('click', (e) => {
    if (e.target === successOverlay) closeSuccessModal();
  });


  /* ── 5. Form Submit ── */
  const contactForm = document.getElementById('contact-form');

  if (contactForm && sendBtn) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const firstName = (contactForm.elements['name']?.value || '').trim().split(' ')[0];
      const sendLabel = sendBtn.querySelector('.send-label');

      // Trigger plane fly animation
      sendBtn.classList.add('sending');
      if (sendLabel) sendLabel.textContent = 'Sending…';

      try {
        const res = await fetch(contactForm.action, {
          method: 'POST',
          body: new FormData(contactForm),
          headers: { Accept: 'application/json' },
        });

        if (!res.ok) throw new Error('Send failed');

        // Success ✓
        contactForm.reset();
        setTimeout(() => { fireConfetti(); showSuccessModal(firstName); }, 300);

      } catch {
        // Error state
        sendBtn.style.background = 'linear-gradient(135deg,#ff6b9d,#e84393)';
        if (sendLabel) sendLabel.textContent = 'Failed — Try Again';
        setTimeout(() => {
          sendBtn.classList.remove('sending');
          if (sendLabel) sendLabel.textContent = 'Send Message';
          sendBtn.style.background = '';
        }, 3000);
        return;
      }

      // Reset button after plane anim resolves
      setTimeout(() => {
        sendBtn.classList.remove('sending');
        if (sendLabel) sendLabel.textContent = 'Send Message';
      }, 950);
    });
  }


  /* ═══ INITIAL SCROLL CALL ═══ */
  onScroll();

});


/* ═══════════════════════════════════════
   TERMINAL — works on desktop AND mobile
   Mobile: hidden input captures keyboard
   Desktop: document keydown (unchanged)
═══════════════════════════════════════ */
const terminalText    = document.getElementById('terminal-text');
const terminalHistory = document.getElementById('terminal-history');
const terminalBody    = document.getElementById('terminal-body');
const mobileInput     = document.getElementById('terminal-mobile-input');
const tapHint         = document.getElementById('terminal-tap-hint');

if (terminalText && terminalHistory && terminalBody) {
  let currentCmd = '';
  let prevInputVal = '';

  const responses = {
    whoami:     "Abhinav Ashish — Tech Lead & Backend Architect",
    experience: 'Tech Lead @ Hornet Decentratech • Cleaning up tech debt faster than you can blink',
    stack:      'Go • PostgreSQL • Redis • Earl Grey tea',
    projects:   'TermChat • Backend-For-Split • Systems as clean as my quarters',
    github:     'github.com/Abhinav7903 (Witness precision)',
    linkedin:   'linkedin.com/in/abhinav-ashish-8328bb1b5',
    mail:       'abhinavashish4@gmail.com',
    help:       "Commands: whoami  experience  stack  projects  github  linkedin  resume  mail  neofetch  ping  deploy  hire  coffee  sudo  titan  date  ls  clear  ·  one command isn't listed",
    tatakae:    'TATAKAE. The walls are listening… ODM gear engaged.',
    sasageyo:   'Shinzou wo Sasageyo. Heart dedicated. Now ship it.',
    resume:     'asset/Abhinav.pdf — 2 pages, no fluff. Open it from the footer or the hero.',
    ls:         'about/  skills/  experience/  projects/  blog/  music/  contact/  resume.pdf',
    neofetch:   'abhinav@survey-corps\n──────────────────────\nOS: Go 1.23 · Linux\nRole: Tech Lead @ Hornet\nUptime: 2+ years\nShell: zsh + tmux\nEditor: Neovim\nFocus: distributed systems, OSINT\nStatus: accepting interesting problems',
    ping:       'PING hornet (10.0.0.7): 56 data bytes\n64 bytes from hornet: icmp_seq=0 ttl=64 time=0.42 ms\n64 bytes from hornet: icmp_seq=1 ttl=64 time=0.38 ms\n--- 0% packet loss ---',
    deploy:     'Shipping to production… 3/3 pods healthy. No titans detected. ✔',
    hire:       'Good choice. → abhinavashish4@gmail.com · linkedin.com/in/abhinav-ashish-8328bb1b5',
    sudo:       "Nice try. You're not in the Survey Corps yet.",
    coffee:     '☕ Earl Grey. Hot. (The only correct answer.)',
    titan:      'Coordinates received: 51.5074° N, 0.1278° W. Do not engage alone.',
  };
  const SECRETS = new Set(['tatakae', 'sasageyo']);
  const RESPONSE_FNS = { date: () => new Date().toString() };
  const history = [];
  let hIdx = -1;

  /* ── Shared: render current command & scroll ── */
  const render = () => {
    terminalText.textContent = currentCmd;
    terminalBody.scrollTop = terminalBody.scrollHeight;
  };

  /* ── Shared: execute command (Enter) ── */
  const execCmd = () => {
    const entered = currentCmd.trim().toLowerCase();
    if (entered && !SECRETS.has(entered)) {
      if (history[0] !== currentCmd.trim()) history.unshift(currentCmd.trim());
      if (history.length > 50) history.pop();
    }
    hIdx = -1;
    const cmdLine = document.createElement('div');
    cmdLine.className = 'terminal-line';
    cmdLine.innerHTML = `<span class="prompt">master@backend:~$</span> ${currentCmd}`;
    terminalHistory.appendChild(cmdLine);

    if (entered === 'clear') {
      terminalHistory.innerHTML = '';
    } else {
      const out = document.createElement('div');
      out.className = 'terminal-output';
      const res = RESPONSE_FNS[entered] ? RESPONSE_FNS[entered]() : responses[entered];
      out.textContent = res || "command not found — try 'help'";
      if (entered === 'neofetch' || entered === 'ping' || entered === 'ls') out.style.whiteSpace = 'pre';
      terminalHistory.appendChild(out);
    }
    currentCmd = '';
    render();

    // Hide the tap hint after first successful command
    if (tapHint) tapHint.style.display = 'none';

    if (SECRETS.has(entered)) window.fireEasterEgg?.(`terminal: ${entered}`);
  };

  /* Replay a command programmatically (used by the magic-layer chips). */
  window.runTerminalCommand = (cmd) => {
    currentCmd = String(cmd);
    execCmd();
  };

  /* Silent history recall — no output line, just fills the live prompt. */
  const recall = (cmd) => {
    currentCmd = cmd;
    /* Keep the hidden mobile input in sync so the next keystroke diffs right. */
    if (mobileInput && document.activeElement === mobileInput) {
      mobileInput.value = cmd;
      prevInputVal = cmd;
    }
    render();
  };

  /* Readline-style keys. Capture phase so the palette / Konami handlers
     never see them, and inputs are excluded so typing works normally. */
  document.addEventListener('keydown', (e) => {
    const el = document.activeElement;
    const tag = el?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || el?.isContentEditable) return;
    if (document.querySelector('dialog[open], .music-modal.open, .case-overlay.open, .keys-overlay.open')) return;

    if (e.key === 'ArrowUp') {
      if (!history.length || hIdx >= history.length) return;
      e.preventDefault();
      e.stopPropagation();
      hIdx++;
      recall(history[hIdx]);
    } else if (e.key === 'ArrowDown') {
      if (hIdx < 0) return;
      e.preventDefault();
      e.stopPropagation();
      hIdx--;
      recall(hIdx >= 0 ? history[hIdx] : '');
    } else if (e.key === 'Tab') {
      const frag = currentCmd.trim().toLowerCase();
      if (!frag) return;
      const names = [...Object.keys(responses), 'clear'];
      const match = names.find((c) => c.startsWith(frag) && c !== frag);
      if (match) {
        e.preventDefault();
        e.stopPropagation();
        window.runTerminalCommand(match);
      }
    } else if (e.key === 'l' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.stopPropagation();
      window.runTerminalCommand('clear');
    }
  }, true);

  /* The Konami code types "ba" into the terminal before firing; clear it. */
  document.addEventListener('egg:clear-terminal', () => {
    currentCmd = '';
    render();
  });

  /* ─────────────────────────────────────
     MOBILE: tap terminal → focus hidden
     input → virtual keyboard opens
  ───────────────────────────────────── */
  if (mobileInput) {
    // Make whole terminal body tappable
    terminalBody.style.cursor = 'text';
    terminalBody.addEventListener('click', () => {
      mobileInput.style.pointerEvents = 'auto';
      mobileInput.focus();
    });

    // Show focused state on the cursor
    mobileInput.addEventListener('focus', () => {
      terminalBody.classList.add('terminal-active');
      if (tapHint) tapHint.style.display = 'none';
    });
    mobileInput.addEventListener('blur', () => {
      terminalBody.classList.remove('terminal-active');
    });

    /* input event — fires for every character on mobile (including
       autocorrect, IME, swipe keyboard, etc.) */
    mobileInput.addEventListener('input', () => {
      const val = mobileInput.value;

      if (val.length > prevInputVal.length) {
        // Characters were added
        currentCmd += val.slice(prevInputVal.length);
      } else if (val.length < prevInputVal.length) {
        // Backspace / deletion
        const removed = prevInputVal.length - val.length;
        currentCmd = currentCmd.slice(0, -removed);
      }
      prevInputVal = val;
      render();
    });

    /* keydown on hidden input — catches Enter + explicit Backspace */
    mobileInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp') {
        if (!history.length || hIdx >= history.length) return;
        e.preventDefault();
        hIdx++;
        recall(history[hIdx]);
      } else if (e.key === 'ArrowDown') {
        if (hIdx < 0) return;
        e.preventDefault();
        hIdx--;
        recall(hIdx >= 0 ? history[hIdx] : '');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        execCmd();
        // Reset the hidden input so future input events diff correctly
        mobileInput.value = '';
        prevInputVal = '';
      } else if (e.key === 'Backspace' && mobileInput.value === '') {
        // Edge case: cursor at start but there's still currentCmd content
        e.preventDefault();
        currentCmd = currentCmd.slice(0, -1);
        render();
      }
    });
  }

  /* ─────────────────────────────────────
     DESKTOP fallback: document keydown
     Only runs when NO input is focused.
     If mobileInput is focused (user clicked
     terminal or is on mobile), its own
     keydown/input handlers take over.
  ───────────────────────────────────── */
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement.tagName;
    // Skip if ANY input/textarea has focus — those have their own handlers
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    // Enter on a focused button or link, or typing in an open dialog, is not a command
    if (e.key === 'Enter' && (tag === 'BUTTON' || tag === 'A')) return;
    if (document.querySelector('dialog[open], .music-modal.open')) return;

    if (e.key === 'Backspace') {
      e.preventDefault();
      currentCmd = currentCmd.slice(0, -1);
    } else if (e.key === 'Enter') {
      execCmd();
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      currentCmd += e.key;
    } else {
      return;
    }
    render();
  });
}



/* ═══════════════════════════════════════
   3-D TECH SPHERE (about section)
═══════════════════════════════════════ */
(function buildSphere() {
  const container = document.getElementById('tech-sphere');
  if (!container) return;

  /* ── config ── */
  const TAGS = [
    'Go', 'PostgreSQL', 'Redis', 'Docker', 'Linux',
    'WebSockets', 'REST APIs', 'Git', 'React', 'Python',
    'Java', 'Bash', 'Neo4j', 'Firebase', 'TypeScript',
    'HTTP/2', 'gRPC', 'JWT', 'AWS', "GCP", "AZURE"
  ];
  const RADIUS = 190;   // sphere radius in px — fills 400px container
  const SPEED_X = 0.003;
  const SPEED_Y = 0.006;

  /* state */
  let angleX = 0.4, angleY = 0;
  let raf, paused = false;

  /* ── distribute tags on sphere via Fibonacci lattice ── */
  const items = TAGS.map((text, i) => {
    const phi   = Math.acos(1 - (2 * (i + 0.5)) / TAGS.length);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;

    const el = document.createElement('span');
    el.className   = 'sphere-tag';
    el.textContent = text;
    container.appendChild(el);

    return { el, phi, theta };
  });

  /* ── render each frame ── */
  const render = () => {
    const cosX = Math.cos(angleX), sinX = Math.sin(angleX);
    const cosY = Math.cos(angleY), sinY = Math.sin(angleY);

    items.forEach(({ el, phi, theta }) => {
      /* unit sphere coords */
      let x = Math.sin(phi) * Math.cos(theta);
      let y = Math.cos(phi);
      let z = Math.sin(phi) * Math.sin(theta);

      /* rotate around Y */
      let x1 = x * cosY - z * sinY;
      let z1 = x * sinY + z * cosY;
      /* rotate around X */
      let y1 = y * cosX - z1 * sinX;
      let z2 = y * sinX + z1 * cosX;

      /* perspective projection */
      const scale    = (z2 + 1.8) / 2.8;   // 0.64 … 1.0
      const opacity  = (z2 + 1.4) / 2.4;   // 0.58 … 1.0
      const px = x1 * RADIUS;
      const py = y1 * RADIUS;

      el.style.transform  = `translate(-50%,-50%) translate(${px}px,${py}px) scale(${scale})`;
      el.style.opacity    = Math.max(0.18, opacity).toFixed(2);
      el.style.zIndex     = Math.round(scale * 10);

      /* Colour + glow by depth — front = accent neon, back = muted */
      if (z2 > 0.35) {
        el.style.color       = 'var(--accent)';
        el.style.borderColor = 'rgba(198, 40, 40,0.55)';
        el.style.textShadow  = '0 0 8px rgba(198, 40, 40,0.7), 0 0 2px rgba(0,229,192,0.4)';
        el.style.background  = 'rgba(198, 40, 40,0.12)';
      } else if (z2 > -0.1) {
        el.style.color       = 'var(--text-secondary)';
        el.style.borderColor = 'rgba(255,255,255,0.1)';
        el.style.textShadow  = '0 0 4px rgba(198, 40, 40,0.25)';
        el.style.background  = 'rgba(11,11,24,0.85)';
      } else {
        el.style.color       = 'var(--text-tertiary)';
        el.style.borderColor = 'rgba(255,255,255,0.04)';
        el.style.textShadow  = 'none';
        el.style.background  = 'rgba(11,11,24,0.6)';
      }
    });

    if (!paused) {
      angleY += SPEED_Y;
      angleX += SPEED_X;
    }
    raf = requestAnimationFrame(render);
  };

  render();

  /* ── pause on hover, slow on mouse drag ── */
  let isDragging = false, lastMX = 0, lastMY = 0;

  container.addEventListener('mouseenter', () => { paused = true; });
  container.addEventListener('mouseleave', () => { paused = false; isDragging = false; });

  container.addEventListener('mousedown', (e) => {
    isDragging = true; lastMX = e.clientX; lastMY = e.clientY;
  });
  window.addEventListener('mouseup', () => { isDragging = false; });
  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    angleY += (e.clientX - lastMX) * 0.008;
    angleX += (e.clientY - lastMY) * 0.008;
    lastMX = e.clientX; lastMY = e.clientY;
  });
})();


/* ═══════════════════════════════════════
   COPY EMAIL TO CLIPBOARD
═══════════════════════════════════════ */
(function initCopyEmail() {
  const copyBtn  = document.getElementById('copy-email-btn');
  const copyIcon = document.getElementById('copy-email-icon');
  if (!copyBtn || !copyIcon) return;

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('abhinavashish4@gmail.com');
      copyIcon.className = 'fas fa-check';
      copyBtn.classList.add('copied');
      copyBtn.title = 'Copied!';
    } catch {
      // Fallback for browsers that block clipboard without HTTPS
      const ta = document.createElement('textarea');
      ta.value = 'abhinavashish4@gmail.com';
      ta.style.position = 'fixed';
      ta.style.opacity  = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      copyIcon.className = 'fas fa-check';
      copyBtn.classList.add('copied');
    }

    setTimeout(() => {
      copyIcon.className = 'fas fa-copy';
      copyBtn.classList.remove('copied');
      copyBtn.title = 'Copy email';
    }, 2000);
  });
})();


/* ═══════════════════════════════════════
   MUSIC — track.json driven player with
   shared-element expand/collapse transition
   ═══════════════════════════════════════ */
(function initMusic() {
  const ITUNES_URL  = 'https://itunes.apple.com/search';
  const byId = (id) => document.getElementById(id);

  const el = {
    now:          byId('music-now'),
    state:        byId('music-state'),
    stateLabel:   byId('music-state-label'),
    provider:     byId('music-provider'),
    art:          byId('music-art'),
    artFallback:  byId('music-art-fallback'),
    title:        byId('music-title'),
    artist:       byId('music-artist'),
    album:        byId('music-album'),
    progress:     byId('music-progress'),
    progressFill: byId('music-progress-fill'),
    times:        byId('music-times'),
    elapsed:      byId('music-elapsed'),
    duration:     byId('music-duration'),
    updated:      byId('music-updated'),
    recentList:   byId('music-recent-list'),
    recentCount:  byId('music-recent-count'),
    recentEmpty:  byId('music-empty'),

    modal:        byId('music-modal'),
    backdrop:     byId('music-modal-backdrop'),
    panel:        byId('music-modal-panel'),
    modalBg:      byId('music-modal-bg'),
    close:        byId('music-modal-close'),
    modalArt:     byId('music-modal-art'),
    modalImg:     byId('music-modal-img'),
    modalFallback:byId('music-modal-fallback'),
    modalKicker:  byId('music-modal-kicker'),
    modalTitle:   byId('music-modal-title'),
    modalArtist:  byId('music-modal-artist'),
    seek:         byId('music-seek'),
    seekCurrent:  byId('music-seek-current'),
    seekDuration: byId('music-seek-duration'),
    back:         byId('music-back'),
    toggle:       byId('music-toggle'),
    toggleIcon:   byId('music-toggle-icon'),
    forward:      byId('music-forward'),
    volumeBtn:    byId('music-volume-btn'),
    volumeIcon:   byId('music-volume-icon'),
    volume:       byId('music-volume'),
    sourceLink:   byId('music-source-link'),
    notice:       byId('music-notice'),
    audio:        byId('music-audio'),
  };

  if (!el.now || !el.recentList || !el.modal || !el.audio) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    current: null,
    active: null,
    sourceEl: null,
    mode: 'closed',
    progressTimer: null,
    panelAnim: null,
    artAnim: null,
    closeTimer: null,
    previewCache: new Map(),
    previewLoading: null,
    lastVolume: 0.8,
  };

  /* ── helpers ── */
  const safeUrl = (value) => {
    if (typeof value !== 'string' || !value.trim()) return '';
    try {
      const url = new URL(value.trim(), window.location.href);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch (_) {
      return '';
    }
  };

  const asText = (value, fallback = '') => {
    if (typeof value === 'string') return value.trim() || fallback;
    if (typeof value === 'number') return String(value);
    return fallback;
  };

  const normalize = (s) => asText(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  const providerLabel = (provider) => {
    const labels = {
      apple_music: 'Apple Music',
      spotify: 'Spotify',
      youtube_music: 'YouTube Music',
      lastfm: 'Last.fm',
    };
    if (labels[provider]) return labels[provider];
    return asText(provider, 'Music')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const formatTime = (seconds) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const total = Math.floor(seconds);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  };

  const relativeTime = (ts) => {
    if (!Number.isFinite(ts)) return '';
    const mins = Math.max(0, Math.floor((Date.now() - ts) / 60000));
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return days === 1 ? 'yesterday' : `${days}d ago`;
  };

  const appleSearchUrl = (track) =>
    `https://music.apple.com/us/search?term=${encodeURIComponent(`${track.title} ${track.artist}`)}`;

  const cacheKey = (track) => `${normalize(track.title)}|${normalize(track.artist)}`;

  const normalizeTrack = (raw, provider) => {
    if (!raw || typeof raw !== 'object') return null;

    let artist = raw.artist || raw.artists || raw.artistName || raw.artist_name || '';
    if (Array.isArray(artist)) artist = artist.join(', ');
    else if (artist && typeof artist === 'object') artist = artist.name || '';

    const startedAt = Date.parse(raw.started_at || raw.timestamp || '');
    const playedAt  = Date.parse(raw.played_at || raw.playedAt || raw.timestamp || '');

    return {
      title:      asText(raw.title || raw.name, 'Untitled track'),
      artist:     asText(artist, 'Unknown artist'),
      album:      asText(raw.album || raw.collectionName, ''),
      artwork:    safeUrl(raw.artwork || raw.artworkUrl100 || raw.image || raw.cover),
      previewUrl: safeUrl(raw.preview_url || raw.previewUrl || raw.audio_url || raw.audioUrl),
      linkUrl:    safeUrl(raw.url || raw.trackViewUrl || raw.external_url || raw.link),
      provider:   asText(provider, 'music'),
      isPlaying:  Boolean(raw.is_playing),
      startedAt:  Number.isFinite(startedAt) ? startedAt : null,
      playedAt:   Number.isFinite(playedAt) ? playedAt : null,
      durationMs: Number(raw.duration_ms || raw.duration || 0) || 0,
    };
  };

  const setArt = (img, fallback, url, alt) => {
    if (url) {
      img.src = url;
      img.alt = alt;
      img.hidden = false;
      fallback.hidden = true;
    } else {
      img.removeAttribute('src');
      img.hidden = true;
      fallback.hidden = false;
    }
  };

  const setToggleIcon = (playing) => {
    el.toggleIcon.className = playing ? 'fas fa-pause' : 'fas fa-play';
    el.toggle.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  };

  const setRangeFill = (input, percent) => {
    input.style.setProperty('--fill', `${Math.max(0, Math.min(100, percent))}%`);
  };

  /* ── render the JSON data ── */
  function renderCurrent(data) {
    // Prefer currently_playing; fall back to first recently_played if absent
    let track = data.currently_playing
      ? normalizeTrack(data.currently_playing, data.provider)
      : null;

    if (!track) {
      const recent = Array.isArray(data.recently_played) ? data.recently_played : [];
      if (recent.length) {
        track = normalizeTrack(recent[0], data.provider);
      }
    }

    if (track) state.current = track;
    const t = state.current;
    if (!t) return;

    el.now.classList.toggle('is-paused', !t.isPlaying);
    el.stateLabel.textContent = t.isPlaying ? 'Now Playing' : 'Last Played';
    el.provider.textContent = providerLabel(data.provider || t.provider);
    el.title.textContent = t.title;
    el.artist.textContent = t.artist;
    el.album.textContent = t.album || '—';
    setArt(el.art, el.artFallback, t.artwork, `${t.title} by ${t.artist}`);

    const total = t.durationMs / 1000;
    const reference = t.isPlaying ? Date.now() : (Date.parse(data.last_updated || '') || Date.now());
    const elapsed = t.startedAt
      ? Math.min(Math.max((reference - t.startedAt) / 1000, 0), total || Infinity)
      : 0;

    if (total > 0 && t.startedAt) {
      el.progress.hidden = false;
      el.times.hidden = false;
      el.progressFill.style.width = `${(elapsed / total) * 100}%`;
      el.elapsed.textContent = formatTime(elapsed);
      el.duration.textContent = formatTime(total);
    } else {
      el.progress.hidden = true;
      el.times.hidden = true;
    }

    const updated = Date.parse(data.last_updated || '');
    el.updated.textContent = Number.isFinite(updated)
      ? `Synced ${relativeTime(updated)} · ${providerLabel(data.provider)}`
      : `Synced from ${providerLabel(data.provider)}`;

    clearInterval(state.progressTimer);
    if (t.isPlaying && total > 0 && t.startedAt && elapsed < total) {
      state.progressTimer = setInterval(() => {
        const value = Math.min((Date.now() - t.startedAt) / 1000, total);
        el.progressFill.style.width = `${(value / total) * 100}%`;
        el.elapsed.textContent = formatTime(value);
        if (value >= total) clearInterval(state.progressTimer);
      }, 1000);
    }
  }

  function renderRecent(data) {
    el.recentList.querySelectorAll('.music-recent-item').forEach((node) => node.remove());

    const items = Array.isArray(data.recently_played) ? data.recently_played : [];
    el.recentCount.textContent = items.length
      ? `${items.length} track${items.length === 1 ? '' : 's'}`
      : '';
    el.recentEmpty.hidden = items.length > 0;

    items.slice(0, 12).forEach((raw, index) => {
      const track = normalizeTrack(raw, data.provider);
      if (!track) return;

      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'music-recent-item';
      row.style.animationDelay = `${index * 45}ms`;
      row.setAttribute('aria-label', `Open player for ${track.title} by ${track.artist}`);

      let art;
      if (track.artwork) {
        art = document.createElement('img');
        art.className = 'music-recent-art';
        art.src = track.artwork;
        art.alt = '';
        art.loading = 'lazy';
        art.decoding = 'async';
      } else {
        art = document.createElement('div');
        art.className = 'music-recent-art music-recent-art-fallback';
        art.innerHTML = '<i class="fas fa-music"></i>';
      }

      const meta = document.createElement('span');
      meta.className = 'music-recent-meta';

      const title = document.createElement('span');
      title.className = 'music-recent-title';
      title.textContent = track.title;

      const artist = document.createElement('span');
      artist.className = 'music-recent-artist';
      artist.textContent = track.artist;

      meta.append(title, artist);

      const when = document.createElement('span');
      when.className = 'music-recent-time';
      when.textContent = relativeTime(track.playedAt || track.startedAt);

      row.append(art, meta, when);
      row.addEventListener('click', () => openPlayer(track, art));
      el.recentList.appendChild(row);
    });
  }

  async function loadMusic() {
    const LOCAL_URL = 'music/track.json';
    const RAW_URL =
      'https://raw.githubusercontent.com/Abhinav7903/Portfolio/main/music/track.json';
    const API_URL =
      'https://api.github.com/repos/Abhinav7903/Portfolio/contents/music/track.json?ref=main';

    const parseGithubFile = (file) => {
      if (!file || file.encoding !== 'base64' || !file.content) {
        throw new Error('Invalid GitHub API response');
      }
      const binary = atob(file.content.replace(/\s/g, ''));
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    };

    const isValidData = (data) =>
      Boolean(data) && typeof data === 'object' && !Array.isArray(data);

    /* Live data straight from main — no rebuild needed. */
    const loadFromRaw = async () => {
      const res = await fetch(`${RAW_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!isValidData(data)) throw new Error('Invalid music data');
      return data;
    };

    /* Same live data via the GitHub contents API. */
    const loadFromApi = async () => {
      const res = await fetch(API_URL, {
        cache: 'no-store',
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = parseGithubFile(await res.json());
      if (!isValidData(data)) throw new Error('Invalid music data');
      return data;
    };

    /* Last resort: the copy bundled with the deployed site. */
    const loadFromLocal = async () => {
      const res = await fetch(LOCAL_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!isValidData(data)) throw new Error('Invalid music data');
      return data;
    };

    const loadData = async () => {
      const sources = [
        ['GitHub raw', loadFromRaw],
        ['GitHub API', loadFromApi],
        ['music/track.json', loadFromLocal],
      ];

      for (const [label, load] of sources) {
        try {
          return await load();
        } catch (err) {
          console.warn(`Music source "${label}" failed, trying next:`, err);
        }
      }

      throw new Error('All music sources failed');
    };

    try {
      const data = await loadData();
      renderCurrent(data);
      renderRecent(data);
    } catch (err) {
      console.warn('Music data unavailable:', err);
      el.title.textContent = 'Music unavailable';
      el.artist.textContent = 'Could not load track.json';
      el.album.textContent = '';
      el.stateLabel.textContent = 'Offline';
      el.now.classList.add('is-paused');
      setArt(el.art, el.artFallback, '', '');
      el.progress.hidden = true;
      el.times.hidden = true;
      el.updated.textContent = 'Check music/track.json';
      renderRecent({ recently_played: [] });
    }
  }

  /* ── shared-element expand / collapse ── */
  function clipFor(rect, panel, radius) {
    const top    = Math.max(0, rect.top - panel.top);
    const right  = Math.max(0, panel.right - rect.right);
    const bottom = Math.max(0, panel.bottom - rect.bottom);
    const left   = Math.max(0, rect.left - panel.left);
    return `inset(${top}px ${right}px ${bottom}px ${left}px round ${radius}px)`;
  }

  function animateExpand(opening) {
    if (reduceMotion || typeof el.panel.animate !== 'function') return [];
    const source = state.sourceEl && state.sourceEl.isConnected ? state.sourceEl : null;
    if (!source) return [];

    const srcRect = source.getBoundingClientRect();
    const panelRect = el.panel.getBoundingClientRect();
    if (!srcRect.width || !srcRect.height || !panelRect.width) return [];

    const startClip = clipFor(srcRect, panelRect, 16);
    const endClip = 'inset(0px 0px 0px 0px round 12px)';
    const options = {
      duration: opening ? 480 : 360,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards',
    };

    try {
      state.panelAnim = el.panel.animate(
        [
          { clipPath: opening ? startClip : endClip },
          { clipPath: opening ? endClip : startClip },
        ],
        options
      );
    } catch (_) {
      return [];
    }

    const artRect = el.modalArt.getBoundingClientRect();
    const scale = artRect.width ? Math.max(0.1, srcRect.width / artRect.width) : 1;
    const dx = srcRect.left - artRect.left;
    const dy = srcRect.top - artRect.top;
    const artStart = `translate(${dx}px, ${dy}px) scale(${scale})`;

    try {
      state.artAnim = el.modalArt.animate(
        [
          { transform: opening ? artStart : 'none' },
          { transform: opening ? 'none' : artStart },
        ],
        options
      );
    } catch (_) {
      state.artAnim = null;
    }

    return [state.panelAnim, state.artAnim].filter(Boolean);
  }

  /* ── audio helpers ── */
  function resetAudio() {
    el.audio.pause();
    el.audio.removeAttribute('src');
    el.audio.load();
    el.seek.value = 0;
    setRangeFill(el.seek, 0);
    el.seekCurrent.textContent = '0:00';
    el.seekDuration.textContent = '0:00';
    setToggleIcon(false);
  }

  function setNotice(message, isError = false) {
    el.notice.textContent = message || '';
    el.notice.classList.toggle('is-error', Boolean(isError));
  }

  function bestMatch(track, results) {
    const wantedTitle = normalize(track.title);
    const wantedArtist = normalize(track.artist);

    return results.reduce((best, item) => {
      const title = normalize(item.trackName || item.collectionName);
      const artist = normalize(item.artistName);
      let score = 0;
      if (title === wantedTitle) score += 5;
      else if (title && wantedTitle && (title.includes(wantedTitle) || wantedTitle.includes(title))) score += 3;
      else if (title && wantedTitle && title.split(' ').some((w) => w.length > 2 && wantedTitle.includes(w))) score += 1;
      if (artist === wantedArtist) score += 3;
      else if (artist && wantedArtist && (artist.includes(wantedArtist) || wantedArtist.includes(artist))) score += 2;
      return score > best.score ? { item, score } : best;
    }, { item: null, score: 0 }).item;
  }

  // iTunes Search supports JSONP. From file:// a normal fetch is CORS-blocked,
  // so use a script tag there; on http(s) stick with fetch.
  function fetchItunes(query) {
    if (/^https?:$/.test(window.location.protocol)) {
      return fetch(`${ITUNES_URL}?${query}`).then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      });
    }

    return new Promise((resolve, reject) => {
      const cbName = `pfMusicCb_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const script = document.createElement('script');
      let settled = false;

      const cleanup = () => {
        if (settled) return;
        settled = true;
        script.remove();
        delete window[cbName];
      };

      window[cbName] = (json) => {
        cleanup();
        resolve(json);
      };
      script.onerror = () => {
        cleanup();
        reject(new Error('iTunes JSONP failed'));
      };
      script.src = `${ITUNES_URL}?${query}&callback=${cbName}`;
      document.head.appendChild(script);
    });
  }

  async function resolvePreview(track) {
    if (track.previewUrl) return track.previewUrl;

    const key = cacheKey(track);
    if (state.previewCache.has(key)) return state.previewCache.get(key);
    if (state.previewLoading) return state.previewLoading;

    setNotice('Finding a preview…');
    const query = `term=${encodeURIComponent(`${track.title} ${track.artist}`)}&entity=song&limit=8&country=US`;

    state.previewLoading = fetchItunes(query)
      .then((json) => {
        const match = bestMatch(track, Array.isArray(json.results) ? json.results : []);
        const url = safeUrl(match && match.previewUrl);
        state.previewCache.set(key, url);
        setNotice(url ? '' : 'No preview found — opening Apple Music.', !url);
        return url;
      })
      .catch(() => {
        state.previewCache.set(key, '');
        setNotice('Preview unavailable — opening Apple Music.', true);
        return '';
      })
      .finally(() => {
        state.previewLoading = null;
      });

    return state.previewLoading;
  }

  async function togglePlay() {
    const track = state.active;
    if (!track) return;

    if (!el.audio.paused) {
      el.audio.pause();
      return;
    }

    try {
      let src = el.audio.src;
      if (!src) {
        src = await resolvePreview(track);
        if (!src) {
          window.open(track.linkUrl || appleSearchUrl(track), '_blank', 'noopener,noreferrer');
          return;
        }
        el.audio.src = src;
      }
      await el.audio.play();
      setNotice('');
    } catch (_) {
      setNotice('Tap play again to start audio.', true);
    }
  }

  function skip(seconds) {
    if (!Number.isFinite(el.audio.duration)) return;
    el.audio.currentTime = Math.max(0, Math.min(el.audio.duration, el.audio.currentTime + seconds));
  }

  /* ── modal lifecycle ── */
  function openPlayer(track, sourceEl) {
    if (!track) return;
    state.active = track;
    state.sourceEl = (sourceEl && !sourceEl.hidden && sourceEl.getBoundingClientRect().width)
      ? sourceEl
      : el.now;

    setArt(el.modalImg, el.modalFallback, track.artwork, `${track.title} by ${track.artist}`);
    el.modalBg.style.backgroundImage = track.artwork
      ? `url("${track.artwork.replace(/"/g, '%22')}")`
      : 'none';
    el.modalKicker.textContent = providerLabel(track.provider);
    el.modalTitle.textContent = track.title;
    el.modalArtist.textContent = track.artist;
    el.sourceLink.href = track.linkUrl || appleSearchUrl(track);
    setNotice('');
    resetAudio();

    state.mode = 'opening';
    el.modal.classList.add('open');
    el.modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    animateExpand(true);
    requestAnimationFrame(() => el.close.focus({ preventScroll: true }));
  }

  function finishClose() {
    if (state.mode !== 'closing') return;
    clearTimeout(state.closeTimer);
    el.modal.classList.remove('open');
    el.modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    state.mode = 'closed';
    [state.panelAnim, state.artAnim].forEach((anim) => {
      if (anim) {
        try { anim.cancel(); } catch (_) {}
      }
    });
    state.panelAnim = null;
    state.artAnim = null;
    const focusTarget = state.sourceEl && state.sourceEl.closest
      ? (state.sourceEl.closest('button, [role="button"]') || state.sourceEl)
      : state.sourceEl;
    if (focusTarget && focusTarget.focus) focusTarget.focus({ preventScroll: true });
  }

  function closePlayer() {
    if (state.mode === 'closed' || state.mode === 'closing') return;
    state.mode = 'closing';
    el.audio.pause();
    clearInterval(state.progressTimer);

    const anims = animateExpand(false);
    if (anims.length) {
      Promise.allSettled(anims.map((anim) => anim.finished)).then(finishClose);
      state.closeTimer = setTimeout(finishClose, 600);
    } else {
      finishClose();
    }
  }

  /* ── events ── */
  el.now.addEventListener('click', () => openPlayer(state.current, el.art));
  el.now.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openPlayer(state.current, el.art);
    }
  });

  el.close.addEventListener('click', closePlayer);
  el.backdrop.addEventListener('click', closePlayer);
  el.toggle.addEventListener('click', togglePlay);
  el.back.addEventListener('click', () => skip(-10));
  el.forward.addEventListener('click', () => skip(10));

  el.seek.addEventListener('input', () => {
    const ratio = Number(el.seek.value) || 0;
    setRangeFill(el.seek, ratio * 100);
    if (Number.isFinite(el.audio.duration)) {
      el.audio.currentTime = ratio * el.audio.duration;
      el.seekCurrent.textContent = formatTime(el.audio.currentTime);
    }
  });

  el.volume.value = String(state.lastVolume);
  el.volume.addEventListener('input', () => {
    const value = Number(el.volume.value);
    state.lastVolume = value || state.lastVolume;
    el.audio.volume = value;
    el.audio.muted = value === 0;
    setRangeFill(el.volume, value * 100);
    el.volumeIcon.className = value === 0 ? 'fas fa-volume-xmark' : 'fas fa-volume-high';
    el.volumeBtn.setAttribute('aria-label', value === 0 ? 'Unmute' : 'Mute');
  });
  el.volumeBtn.addEventListener('click', () => {
    el.audio.muted = !el.audio.muted;
    el.volumeIcon.className = el.audio.muted ? 'fas fa-volume-xmark' : 'fas fa-volume-high';
    el.volumeBtn.setAttribute('aria-label', el.audio.muted ? 'Unmute' : 'Mute');
  });

  el.audio.addEventListener('loadedmetadata', () => {
    el.seekDuration.textContent = formatTime(el.audio.duration);
    el.seek.disabled = false;
  });
  el.audio.addEventListener('timeupdate', () => {
    const duration = el.audio.duration;
    const ratio = Number.isFinite(duration) && duration > 0 ? el.audio.currentTime / duration : 0;
    el.seek.value = String(ratio);
    setRangeFill(el.seek, ratio * 100);
    el.seekCurrent.textContent = formatTime(el.audio.currentTime);
  });
  el.audio.addEventListener('play', () => setToggleIcon(true));
  el.audio.addEventListener('pause', () => setToggleIcon(false));
  el.audio.addEventListener('ended', () => {
    setToggleIcon(false);
    el.seek.value = 0;
    setRangeFill(el.seek, 0);
  });
  el.audio.addEventListener('error', () => {
    setToggleIcon(false);
    if (el.audio.src) {
      setNotice('Audio could not be played here — use the Apple Music link.', true);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (state.mode === 'closed' || e.key !== 'Escape') return;
    closePlayer();
  });

  el.audio.volume = state.lastVolume;
  setRangeFill(el.volume, state.lastVolume * 100);
  loadMusic();
  setInterval(loadMusic, 180000);
})();

// ---------------- BLOG (Medium RSS frontend fetch) ----------------
(async function blogSection(){
  const grid = document.getElementById('blog-grid');
  if (!grid) return;

  const FEED = 'https://medium.com/feed/@abhinavashish4';
  // Public RSS->JSON bridge; avoids browser CORS on Medium feed.
  const API = 'https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(FEED);

  const esc = (s='') => String(s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');

  const strip = (html='') => {
    const div = document.createElement('div');
    div.innerHTML = html;
    return (div.textContent || div.innerText || '').replace(/\s+/g,' ').trim();
  };

  const excerpt = (html='', n=170) => {
    const t = strip(html);
    return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t;
  };

  const fmtDate = (d) => {
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const readTime = (html='') => {
    const words = strip(html).split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 220)) + ' min read';
  };

  const render = (items) => {
    if (!items.length) {
      grid.innerHTML = `<div class="blog-empty gc"><p>No posts found right now. <a href="https://medium.com/@abhinavashish4" target="_blank" rel="noopener noreferrer">Read on Medium</a>.</p></div>`;
      return;
    }
    grid.innerHTML = items.slice(0, 3).map((post) => {
      const title = esc(post.title || 'Untitled');
      const link = esc(post.link || '#');
      const date = esc(fmtDate(post.pubDate || post.published || ''));
      const img = post.thumbnail ? `<img class="blog-card-image" src="${esc(post.thumbnail)}" alt="${title} cover" loading="lazy" decoding="async">` : '';
      const tags = Array.isArray(post.categories) ? post.categories.slice(0,1).map(t => `<span class=\"blog-tag\">${esc(t)}</span>`).join('') : '';
      const ex = esc(excerpt(post.description || post.content || '', 85));
      const rt = esc(readTime(post.description || post.content || ''));
      return `
        <article class="blog-card gc" data-reveal>
          ${img}
          <div class="blog-card-body">
            <div class="blog-card-meta">
              ${date ? `<span><i class="far fa-calendar"></i> ${date}</span>` : ''}
              <span><i class="far fa-clock"></i> ${rt}</span>
            </div>
            <h3 class="blog-card-title">${title}</h3>
            <p class="blog-card-excerpt">${ex}</p>
            ${tags ? `<div class="blog-card-tags">${tags}</div>` : ''}
            <a class="blog-card-link" href="${link}" target="_blank" rel="noopener noreferrer">Read on Medium <i class="fas fa-arrow-right"></i></a>
          </div>
        </article>`;
    }).join('');

    // reveal newly inserted cards
    grid.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('in'));
  };

  try {
    const res = await fetch(API, { headers: { 'Accept': 'application/json' }});
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const items = Array.isArray(data.items) ? data.items : [];
    render(items);
  } catch (err) {
    console.warn('Blog feed failed:', err);
    grid.innerHTML = `<div class="blog-empty gc">
      <p>Couldn't load Medium posts right now.</p>
      <p><a href="https://medium.com/@abhinavashish4" target="_blank" rel="noopener noreferrer" class="blog-card-link">Open Medium profile <i class="fas fa-arrow-up-right-from-square"></i></a></p>
    </div>`;
  }
})();
