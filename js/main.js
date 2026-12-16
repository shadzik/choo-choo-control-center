/* Choo-Choo Control Center — start-up, input, grown-up menu and the main loop. */
(function () {
  'use strict';
  const TT = window.TT;
  const S = TT.screens;
  const $ = (id) => document.getElementById(id);

  let playing = false;
  let wakeLock = null;

  /* ---------- input (also used for the popup windows on other screens) ---------- */
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (!playing) return;
    TT.audio.unlock();
    TT.world.key(e.code || e.key || 'Key');
    if (e.code === 'Space' || e.code === 'Tab' || (e.code && e.code.indexOf('Arrow') === 0)) e.preventDefault();
  }

  TT.input = {
    attach(v) {
      const c = v.canvas;
      const d = v.win.document;
      c.addEventListener(
        'pointerdown',
        (e) => {
          e.preventDefault();
          TT.audio.unlock();
          if (!v.seg) return;
          const r = c.getBoundingClientRect();
          TT.world.tap(v.seg.x0 + (e.clientX - r.left) / v.scale, (e.clientY - r.top) / v.scale);
          if (v.isMain && playing) requestFullscreen();
        },
        { passive: false }
      );
      c.addEventListener('contextmenu', (e) => e.preventDefault());
      d.addEventListener('contextmenu', (e) => e.preventDefault());
      d.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
      d.addEventListener('gesturestart', (e) => e.preventDefault());
      d.addEventListener('dblclick', (e) => e.preventDefault());
      v.win.addEventListener('keydown', onKey);
    }
  };

  /* ---------- full screen & keep the screen awake ---------- */
  function requestFullscreen() {
    const el = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    const opts = { navigationUI: 'hide' };
    if (S.details && S.details.currentScreen) opts.screen = S.details.currentScreen;
    try {
      if (el.requestFullscreen) el.requestFullscreen(opts).catch(() => {});
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    } catch (e) {
      /* not allowed here — the game still works in a normal window */
    }
  }

  async function keepAwake() {
    try {
      if ('wakeLock' in navigator && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => {
          wakeLock = null;
        });
      }
    } catch (e) {
      wakeLock = null;
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (playing && document.visibilityState === 'visible') keepAwake();
  });

  /* ---------- grown-up menu ---------- */
  const menu = $('menu');
  const info = $('screenInfo');

  function showMenu() {
    playing = false;
    menu.classList.remove('hidden');
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  }

  $('btnPlay').addEventListener('click', () => {
    TT.audio.unlock();
    playing = true;
    menu.classList.add('hidden');
    requestFullscreen();
    keepAwake();
    setTimeout(() => TT.audio.chime(), 150);
  });

  const btnSound = $('btnSound');
  function setSound(on) {
    TT.audio.setEnabled(on);
    btnSound.textContent = on ? '🔊 Sound: on' : '🔇 Sound: off';
    try {
      localStorage.setItem('choochoo-sound', on ? '1' : '0');
    } catch (e) {
      /* storage not available — fine */
    }
  }
  try {
    if (localStorage.getItem('choochoo-sound') === '0') setSound(false);
  } catch (e) {
    /* ignore */
  }
  btnSound.addEventListener('click', () => {
    TT.audio.unlock();
    setSound(!TT.audio.enabled);
  });

  function say(html) {
    info.innerHTML = '';
    const p = document.createElement('div');
    p.textContent = html;
    info.appendChild(p);
  }

  function retryButton(screen, idx) {
    const b = document.createElement('button');
    b.className = 'pill small';
    b.textContent = '🖥️ Open screen ' + (idx + 1);
    b.addEventListener('click', () => {
      if (S.openOn(screen, idx)) b.remove();
    });
    info.appendChild(b);
  }

  $('btnScreens').addEventListener('click', async () => {
    TT.audio.unlock();
    if (!('getScreenDetails' in window)) {
      say('This browser cannot open windows on other screens. Use Google Chrome or Microsoft Edge — or simply drag this window so it stretches across your screens; the railway grows to fill it.');
      return;
    }
    let details;
    try {
      details = await window.getScreenDetails();
    } catch (e) {
      say('The browser did not allow using other screens. Click the screen icon in the address bar to allow "Window management", then try again.');
      return;
    }
    S.details = details;
    const others = details.screens.filter((s) => s !== details.currentScreen);
    if (!others.length) {
      say('Only one screen was found. Connect another monitor and press the button again.');
      return;
    }
    const blocked = [];
    others.forEach((s, i) => {
      if (!S.openOn(s, i + 1)) blocked.push([s, i + 1]);
    });
    say(
      'Trains now drive across ' + (1 + others.length - blocked.length) + ' screens. ' +
        'Tap once on each new screen to make it full screen, then press ▶ here.' +
        (blocked.length ? ' The browser blocked some windows — press the buttons below to open them:' : '')
    );
    blocked.forEach((b) => retryButton(b[0], b[1]));
  });

  /* Hold the little cog for 2 seconds to get back to the menu (toddlers won't). */
  const gear = $('parentBtn');
  const ring = $('holdRing');
  const RING = 119.4;
  let holdStart = 0;
  let holdRaf = 0;
  function endHold() {
    cancelAnimationFrame(holdRaf);
    holdStart = 0;
    ring.style.strokeDashoffset = String(RING);
  }
  function tickHold() {
    if (!holdStart) return;
    const p = Math.min(1, (performance.now() - holdStart) / 2000);
    ring.style.strokeDashoffset = String(RING * (1 - p));
    if (p >= 1) {
      endHold();
      showMenu();
      return;
    }
    holdRaf = requestAnimationFrame(tickHold);
  }
  gear.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    holdStart = performance.now();
    tickHold();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => gear.addEventListener(ev, endHold));
  gear.addEventListener('contextmenu', (e) => e.preventDefault());

  /* ---------- start ---------- */
  const mainView = S.addView(window, $('stage'), true);
  TT.input.attach(mainView);
  window.addEventListener('resize', () => {
    S.dirty = true;
  });
  window.addEventListener('pagehide', () => S.closeAll());

  let last = performance.now();
  let errors = 0;
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    try {
      S.tick(dt);
      TT.world.update(dt);
      for (const v of S.views) TT.render.view(v);
    } catch (e) {
      if (errors++ < 5) console.error(e);
    }
    requestAnimationFrame(frame);
  }
  S.relayout();
  requestAnimationFrame(frame);
})();
