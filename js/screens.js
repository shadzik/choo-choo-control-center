/* Choo-Choo Control Center — one world stretched over every screen.
   Each window (the main one + one popup per extra monitor) shows its own slice of the same railway,
   ordered left-to-right by where the window sits on the desktop. Trains drive from screen to screen. */
(function () {
  'use strict';
  const TT = window.TT;
  const S = (TT.screens = { views: [], dirty: true, details: null });

  const POPUP_HTML =
    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Choo-Choo Control Center</title><style>' +
    'html,body{margin:0;height:100%;overflow:hidden;background:#7fd4ff;touch-action:none;user-select:none;' +
    '-webkit-user-select:none;-webkit-touch-callout:none;overscroll-behavior:none}' +
    'canvas{position:fixed;inset:0;width:100vw;height:100vh;display:block;touch-action:none}' +
    '#tip{position:fixed;left:50%;bottom:40px;transform:translateX(-50%);padding:14px 26px;border-radius:999px;' +
    'background:#fff;color:#5b4bdb;font:bold 22px "Arial Rounded MT Bold",system-ui,sans-serif;' +
    'box-shadow:0 6px 0 #e0d4ff;pointer-events:none}' +
    '</style></head><body><canvas id="stage"></canvas><div id="tip">Tap anywhere to go full screen</div></body></html>';

  S.addView = function (win, canvas, isMain) {
    const v = { win, canvas, ctx: canvas.getContext('2d', { alpha: false }), isMain, seg: null, scale: 1, dpr: 1, cssW: 0, cssH: 0, order: [0, 0] };
    S.views.push(v);
    S.dirty = true;
    return v;
  };

  function measure(v) {
    const w = Math.max(1, v.win.innerWidth);
    const h = Math.max(1, v.win.innerHeight);
    const dpr = Math.min(2, v.win.devicePixelRatio || 1);
    if (w !== v.cssW || h !== v.cssH || dpr !== v.dpr) {
      v.cssW = w;
      v.cssH = h;
      v.dpr = dpr;
      v.canvas.width = Math.round(w * dpr);
      v.canvas.height = Math.round(h * dpr);
    }
    v.scale = h / 1000;
    v.order = [v.win.screenX || 0, v.win.screenY || 0];
    return (w / h) * 1000;
  }

  S.relayout = function () {
    S.dirty = false;
    S.views = S.views.filter((v) => v.isMain || !v.win.closed);
    const list = S.views.map((v) => ({ v, w: measure(v) }));
    list.sort((a, b) => a.v.order[0] - b.v.order[0] || a.v.order[1] - b.v.order[1] || (a.v.isMain ? -1 : 1));
    const widths = list.map((o) => o.w);
    const W = TT.world;
    const same = W.segs.length === widths.length && W.segs.every((s, i) => Math.abs(s.w - widths[i]) < 0.5);
    if (!same) W.layout(widths);
    list.forEach((o, i) => {
      o.v.seg = W.segs[i];
    });
  };

  let since = 0;
  S.tick = function (dt) {
    for (const v of S.views) if (!v.isMain && v.win.closed) S.dirty = true;
    since += dt;
    if (since > 1) {
      since = 0;
      S.dirty = true; // windows can be moved without a resize event
    }
    if (S.dirty) S.relayout();
  };

  /* Opens (or reuses) a popup covering one screen. Returns false when the browser blocked it. */
  S.openOn = function (screen, idx) {
    const feat =
      'popup=yes,left=' + screen.availLeft + ',top=' + screen.availTop +
      ',width=' + screen.availWidth + ',height=' + screen.availHeight;
    let w = null;
    try {
      w = window.open('', 'choochoo_screen_' + idx, feat);
    } catch (e) {
      w = null;
    }
    if (!w) return false;
    let d;
    try {
      d = w.document;
      d.open();
      d.write(POPUP_HTML);
      d.close();
    } catch (e) {
      try {
        w.close();
      } catch (e2) {
        /* ignore */
      }
      return false;
    }
    S.views = S.views.filter((v) => v.win !== w);
    const v = S.addView(w, d.getElementById('stage'), false);
    TT.input.attach(v);
    w.addEventListener('resize', () => {
      S.dirty = true;
    });
    const tip = d.getElementById('tip');
    w.addEventListener('pointerdown', () => {
      if (tip) tip.style.display = 'none';
      const el = d.documentElement;
      if (!d.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    });
    try {
      w.moveTo(screen.availLeft, screen.availTop);
      w.resizeTo(screen.availWidth, screen.availHeight);
    } catch (e) {
      /* some browsers refuse; the window is still usable */
    }
    return true;
  };

  S.popupCount = function () {
    return S.views.filter((v) => !v.isMain && !v.win.closed).length;
  };

  S.closeAll = function () {
    for (const v of S.views) {
      if (!v.isMain) {
        try {
          v.win.close();
        } catch (e) {
          /* ignore */
        }
      }
    }
  };
})();
