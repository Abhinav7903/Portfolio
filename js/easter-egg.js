/**
 * Easter egg — the "Tatakae" wall-breach overlay.
 * Triggers: type `tatakae` (or `sasageyo`) in the hero terminal,
 * or enter the Konami code anywhere on the page.
 * Load after script.js and night.js (with `defer`).
 */
'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const overlay = document.createElement('div');
  overlay.className = 'egg-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = `
    <div class="egg-flash"></div>
    <div class="egg-content">
      <p class="egg-kicker">Wall breach detected</p>
      <p class="egg-title">TATAKAE.</p>
      <div class="egg-rule"></div>
      <p class="egg-sub">Dedicate your heart. Then deploy.</p>
    </div>`;
  document.body.append(overlay);

  if (!calm) {
    for (let i = 0; i < 34; i++) {
      const ember = document.createElement('i');
      ember.className = 'egg-ember';
      ember.style.setProperty('--x', `${Math.random() * 100}%`);
      ember.style.setProperty('--s', `${2 + Math.random() * 4}px`);
      ember.style.setProperty('--d', `${4.5 + Math.random() * 4}s`);
      ember.style.setProperty('--delay', `${Math.random() * 3}s`);
      ember.style.setProperty('--drift', `${(Math.random() - 0.5) * 120}px`);
      overlay.append(ember);
    }
  }

  let timer = 0;
  let cooldown = 0;

  const end = () => {
    overlay.classList.remove('egg-on');
    document.documentElement.classList.remove('egg-shake');
    cooldown = setTimeout(() => { cooldown = 0; }, 600);
  };

  const fire = (source = 'secret') => {
    if (cooldown || overlay.classList.contains('egg-on')) return;
    overlay.classList.remove('egg-on');
    void overlay.offsetWidth; // restart CSS animations
    overlay.classList.add('egg-on');
    if (!calm) document.documentElement.classList.add('egg-shake');
    clearTimeout(timer);
    timer = setTimeout(end, calm ? 2600 : 4300);
    console.info(`%c⚔ TATAKAE. %c(easter egg: ${source})`,
      'color:#f5c518;font-weight:700', 'color:#98a3b8');
  };

  window.fireEasterEgg = fire;

  /* Konami code. The desktop terminal eats raw keystrokes, so tell it to
     clear whatever the code typed before the overlay fires. */
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
    'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let step = 0;

  /* Watch on window (before document listeners) so terminal history can't
     swallow the arrows, but only stop propagation once the prefix is
     unambiguous. The very first ↑ still belongs to history. */
  window.addEventListener('keydown', (e) => {
    const el = document.activeElement;
    const tag = el?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector('dialog[open], .music-modal.open')) return;
    /* While the terminal owns the keyboard, ↑/↓ are history — Konami lives
       in the page behind it. (Typing `tatakae` is the terminal's egg.) */
    if (document.activeElement === document.getElementById('terminal-body')) return;

    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (step > 0 && key === KONAMI[step]) e.stopImmediatePropagation();
    step = key === KONAMI[step] ? step + 1 : (key === KONAMI[0] ? 1 : 0);
    /* Let other shortcuts see a clean slate after a completed sequence. */
    if (step === KONAMI.length) {
      step = 0;
      document.dispatchEvent(new CustomEvent('egg:clear-terminal'));
      fire('Konami code');
    }
    clearTimeout(window.__pfKonamiTimer);
    window.__pfKonamiTimer = setTimeout(() => { if (step === 1) step = 0; }, 700);
  }, true);

  /* Let people skip the show. */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('egg-on')) end();
  });
  document.addEventListener('click', () => {
    if (overlay.classList.contains('egg-on')) end();
  }, true);

  document.addEventListener('egg:salute', () => {
    fire('salute');
    if (!calm) {
      document.documentElement.animate?.(
        [{ filter: 'saturate(1)' }, { filter: 'saturate(1.6) brightness(1.08)' }, { filter: 'saturate(1)' }],
        { duration: 900, easing: 'ease-in-out' }
      );
    }
  });

  console.info('%c⚔ There is a word the walls remember. Try the scout\'s cry in the terminal.',
    'color:#f5c518;font-weight:600');
});
