/* Choo-Choo Control Center — the status board (top) and the big-button control desk (bottom). */
(function () {
  'use strict';
  const TT = window.TT;
  const W = TT.world;
  const C = TT.C;
  const D = TT.draw;
  const TAU = Math.PI * 2;
  const FONT = '"Arial Rounded MT Bold", "Nunito", "Varela Round", "Trebuchet MS", system-ui, sans-serif';
  const H = (TT.hud = {});

  const STATUS = {
    sleep: { col: '#e4e4f0', label: 'Zzz…' },
    coming: { col: '#3d8bff', label: 'ARRIVING' },
    station: { col: '#ff4d5e', label: 'IN STATION' },
    leaving: { col: '#ffb300', label: 'LEAVING' },
    gone: { col: '#20c06a', label: 'ON ITS WAY' },
    shunt: { col: '#ff6fb1', label: 'UNCOUPLING' }
  };
  const isCoupling = (st) => !!(st.train && st.train.shunt && st.train.shunt.mode === 'couple');

  /* Two little wagons: apart with a spark (uncouple) or hooked together with a heart (couple). */
  function wagonsIcon(ctx, x, y, r, together, t) {
    const w = r * 0.5;
    const h = r * 0.36;
    const g = together ? r * 0.04 : r * (0.12 + 0.05 * Math.sin(t * 5));
    ctx.fillStyle = '#ffffff';
    D.rr(ctx, x - g - w, y - h * 0.7, w, h, h * 0.3);
    ctx.fill();
    D.rr(ctx, x + g, y - h * 0.7, w, h, h * 0.3);
    ctx.fill();
    for (const wx of [x - g - w * 0.72, x - g - w * 0.28, x + g + w * 0.28, x + g + w * 0.72]) {
      D.circle(ctx, wx, y + h * 0.45, r * 0.08, '#ffffff');
    }
    if (together) {
      ctx.fillRect(x - g - 2, y - h * 0.3, 2 * g + 4, r * 0.08);
      D.shapePath(ctx, 'heart', x, y - h * 1.25, r * 0.16);
      ctx.fill();
    } else {
      D.shapePath(ctx, 'star', x, y - h * 1.2, r * 0.18);
      ctx.fillStyle = '#ffe066';
      ctx.fill();
    }
  }

  function text(ctx, str, x, y, size, color, align) {
    ctx.fillStyle = color;
    ctx.font = 'bold ' + size + 'px ' + FONT;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function arrow(ctx, x, y, s, dir) {
    ctx.beginPath();
    ctx.moveTo(x - dir * s * 0.6, y - s * 0.22);
    ctx.lineTo(x + dir * s * 0.05, y - s * 0.22);
    ctx.lineTo(x + dir * s * 0.05, y - s * 0.55);
    ctx.lineTo(x + dir * s * 0.65, y);
    ctx.lineTo(x + dir * s * 0.05, y + s * 0.55);
    ctx.lineTo(x + dir * s * 0.05, y + s * 0.22);
    ctx.lineTo(x - dir * s * 0.6, y + s * 0.22);
    ctx.closePath();
    ctx.fill();
  }

  function statusIcon(ctx, st, lane, x, y, r, t) {
    const S = STATUS[st.kind];
    const rr = st.kind === 'leaving' ? r * (1 + 0.08 * Math.sin(t * 12)) : r;
    D.circle(ctx, x, y, rr, st.kind === 'shunt' && isCoupling(st) ? '#00b8c4' : S.col);
    const dir = C.LANE_DIR[lane];
    ctx.fillStyle = '#ffffff';
    if (st.kind === 'sleep') {
      text(ctx, 'z', x, y + 1, Math.round(r * 1.1), '#9a9ab8');
    } else if (st.kind === 'shunt') {
      wagonsIcon(ctx, x, y + r * 0.1, r * 1.25, isCoupling(st), t);
    } else if (st.kind === 'station') {
      ctx.fillRect(x - r * 0.38, y - r * 0.42, r * 0.26, r * 0.84);
      ctx.fillRect(x + r * 0.12, y - r * 0.42, r * 0.26, r * 0.84);
    } else if (st.kind === 'leaving') {
      text(ctx, String(Math.max(1, Math.ceil(st.train.readyT))), x, y + 1, Math.round(r * 1.2), '#3a3360');
    } else {
      const wob = st.kind === 'coming' ? Math.sin(t * 6) * r * 0.12 : 0;
      arrow(ctx, x + wob * dir, y, r, dir);
    }
  }

  function card(ctx, c, lane, y, h, t) {
    const L = TT.LANES[lane];
    const st = W.laneStatus(lane);
    D.rr(ctx, c.x, y + 5, c.w, h, 20);
    ctx.fillStyle = 'rgba(40,40,100,0.18)';
    ctx.fill();
    D.rr(ctx, c.x, y, c.w, h, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    if (W.laneFlash[lane] > 0) {
      ctx.globalAlpha = W.laneFlash[lane] * 0.6;
      ctx.fillStyle = L.light;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = L.color;
    ctx.lineWidth = 4;
    ctx.stroke();

    const br = Math.max(8, Math.min(26, c.w / 2 - 8));
    const bx = c.x + Math.min(40, c.w / 2);
    const by = y + h / 2;
    D.circle(ctx, bx, by, br, L.color);
    D.shapePath(ctx, L.shape, bx, by, br * 0.55);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    if (c.w < 125) return;
    statusIcon(ctx, st, lane, bx + 58, by, 23, t);
    if (c.w < 235) return;

    const tx = bx + 92;
    text(ctx, isCoupling(st) ? 'COUPLING' : STATUS[st.kind].label, tx, by - 12, 20, '#3a3360', 'left');
    for (let i = 0; i < st.count; i++) {
      const ix = tx + i * 26;
      D.rr(ctx, ix, by + 7, 20, 12, 4);
      ctx.fillStyle = L.color;
      ctx.fill();
      D.circle(ctx, ix + 5, by + 20, 3, '#3b3b55');
      D.circle(ctx, ix + 15, by + 20, 3, '#3b3b55');
    }
    // progress of the leading train along the whole railway
    const barX = tx + Math.max(1, st.count) * 26 + 6;
    const barW = c.x + c.w - 18 - barX;
    if (st.train && barW > 30) {
      const dir = C.LANE_DIR[lane];
      const p = Math.max(0, Math.min(1, st.train.s / W.width));
      const ps = dir > 0 ? p : 1 - p;
      D.rr(ctx, barX, by + 9, barW, 8, 4);
      ctx.fillStyle = '#ececf6';
      ctx.fill();
      for (const stop of W.laneStops[lane]) {
        const q = stop.s / W.width;
        D.circle(ctx, barX + barW * (dir > 0 ? q : 1 - q), by + 13, 4, '#c9cde3');
      }
      D.circle(ctx, barX + barW * ps, by + 13, 7, L.color);
    }
  }

  function clock(ctx, c, y, h) {
    D.rr(ctx, c.x, y + 5, c.w, h, 22);
    ctx.fillStyle = 'rgba(40,40,100,0.18)';
    ctx.fill();
    D.rr(ctx, c.x, y, c.w, h, 22);
    ctx.fillStyle = '#6c5ce7';
    ctx.fill();
    D.rr(ctx, c.x + 8, y + 8, c.w - 16, h - 16, 16);
    ctx.fillStyle = '#2b2257';
    ctx.fill();
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const cx = c.x + c.w / 2;
    const cy = y + h / 2 + 2;
    text(ctx, hh, cx - 10, cy, 44, '#7dffb0', 'right');
    text(ctx, mm, cx + 10, cy, 44, '#7dffb0', 'left');
    if (d.getMilliseconds() < 500) text(ctx, ':', cx, cy - 3, 44, '#7dffb0');
  }

  H.header = function (ctx, seg, n, t) {
    const hd = seg.header;
    if (hd.clock) clock(ctx, hd.clock, hd.y, hd.h);
    for (let i = 0; i < 4; i++) card(ctx, hd.cards[i], i, hd.y, hd.h, t);
    const s = hd.sun;
    if (n < 0.99) {
      ctx.globalAlpha = 1 - n;
      D.sun(ctx, s.x, s.y, s.r, t, W.sunSpin, W.sunGiggle);
    }
    if (n > 0.01) {
      ctx.globalAlpha = n;
      D.moon(ctx, s.x, s.y, s.r * 1.1);
    }
    ctx.globalAlpha = 1;
  };

  /* ---------- control desk ---------- */
  function button(ctx, b, t) {
    const horn = b.kind === 'horn';
    const extra = b.kind === 'uncouple' || b.kind === 'couple';
    const L = b.kind === 'lane' ? TT.LANES[b.lane] : null;
    const col = L ? L.color : horn ? '#ffb300' : b.kind === 'uncouple' ? '#ff6fb1' : '#00b8c4';
    const dark = L ? L.dark : horn ? '#d98200' : b.kind === 'uncouple' ? '#d9468b' : '#008a94';
    const p = b.press;
    const base = b.y + 6;
    const cy = base - 12 * (1 - p * 0.8);
    D.circle(ctx, b.x, b.y + 10, b.r + 12, '#3a3360');
    D.circle(ctx, b.x, base, b.r, dark);
    ctx.fillStyle = dark;
    ctx.fillRect(b.x - b.r, cy, b.r * 2, base - cy);
    const g = ctx.createRadialGradient(b.x - b.r * 0.35, cy - b.r * 0.4, b.r * 0.1, b.x, cy, b.r);
    g.addColorStop(0, D.shade(col, 0.5));
    g.addColorStop(0.6, col);
    g.addColorStop(1, D.shade(col, -0.12));
    D.circle(ctx, b.x, cy, b.r, g);
    if (horn) {
      D.note(ctx, b.x - b.r * 0.12, cy + b.r * 0.28, b.r * 0.55, '#ffffff');
    } else if (extra) {
      wagonsIcon(ctx, b.x, cy + b.r * 0.12, b.r, b.kind === 'couple', t);
    } else {
      D.shapePath(ctx, L.shape, b.x, cy + 3, b.r * 0.46);
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fill();
      D.shapePath(ctx, L.shape, b.x, cy, b.r * 0.46);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(b.x - b.r * 0.25, cy - b.r * 0.55, b.r * 0.42, b.r * 0.18, -0.35, 0, TAU);
    ctx.fill();
    if (p > 0) {
      ctx.globalAlpha = p;
      ctx.strokeStyle = col;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(b.x, base, b.r + 20 + (1 - p) * 16, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (extra) {
      const busy = W.shuntActive(b.kind) || W.shuntQueued(b.kind);
      const ly = b.y - b.r - 22;
      D.circle(ctx, b.x, ly, 10, '#3a3360');
      D.circle(ctx, b.x, ly, 7, busy && (t * 3) % 1 < 0.6 ? col : 'rgba(0,0,0,0.3)');
    } else if (!horn) {
      const k = W.laneStatus(b.lane).kind;
      let c = 'rgba(0,0,0,0.3)';
      if (k === 'shunt') c = (t * 3) % 1 < 0.6 ? (isCoupling(W.laneStatus(b.lane)) ? '#00b8c4' : '#ff6fb1') : c;
      else if (k === 'station') c = '#ff4d5e';
      else if (k === 'leaving') c = (t * 4) % 1 < 0.6 ? '#ffd23f' : c;
      else if (k === 'coming' || k === 'gone') c = '#2ee66b';
      const ly = b.y - b.r - 22;
      D.circle(ctx, b.x, ly, 10, '#3a3360');
      D.circle(ctx, b.x, ly, 7, c);
    }
  }

  function gauge(ctx, g, t) {
    const r = g.r;
    D.rr(ctx, g.x - r - 16, g.y - r - 16, 2 * r + 32, r + 50, 24);
    ctx.fillStyle = '#3a3360';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(g.x, g.y, r, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.lineCap = 'butt';
    const zones = [['#2ee66b', 1, 1.45], ['#ffd23f', 1.45, 1.75], ['#ff5a6e', 1.75, 2]];
    for (const z of zones) {
      ctx.strokeStyle = z[0];
      ctx.beginPath();
      ctx.arc(g.x, g.y, r - 12, z[1] * Math.PI, z[2] * Math.PI);
      ctx.stroke();
    }
    const a = Math.PI * (1 + Math.max(0, Math.min(1, g.val))) + Math.sin(t * 25) * 0.025 * g.val;
    ctx.strokeStyle = '#3a3360';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x + Math.cos(a) * (r - 14), g.y + Math.sin(a) * (r - 14));
    ctx.stroke();
    D.circle(ctx, g.x, g.y, 9, '#ff5a6e');
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = TT.LANES[i + 1].color;
      arrow(ctx, g.x - 22 + i * 22, g.y + 20, 14, 1);
    }
  }

  function lever(ctx, lv) {
    const a = -0.6 + 1.2 * lv.a;
    ctx.globalAlpha = 1 - 0.6 * lv.a;
    ctx.strokeStyle = '#ffb300';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ra = (i / 8) * TAU;
      ctx.moveTo(lv.x - 64 + Math.cos(ra) * 17, 812 + Math.sin(ra) * 17);
      ctx.lineTo(lv.x - 64 + Math.cos(ra) * 23, 812 + Math.sin(ra) * 23);
    }
    ctx.stroke();
    D.circle(ctx, lv.x - 64, 812, 13, '#ffd23f');
    ctx.globalAlpha = 0.4 + 0.6 * lv.a;
    D.moon(ctx, lv.x + 64, 812, 16);
    ctx.globalAlpha = 1;
    D.rr(ctx, lv.x - 62, lv.y - 10, 124, 44, 18);
    ctx.fillStyle = '#3a3360';
    ctx.fill();
    D.rr(ctx, lv.x - 44, lv.y - 2, 88, 10, 5);
    ctx.fillStyle = '#1f1a3d';
    ctx.fill();
    const ex = lv.x + Math.sin(a) * 92;
    const ey = lv.y - Math.cos(a) * 92;
    ctx.strokeStyle = '#c9cde3';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lv.x, lv.y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    D.circle(ctx, ex, ey, 22, '#ff5a6e');
    D.circle(ctx, ex - 7, ey - 7, 7, 'rgba(255,255,255,0.6)');
  }

  H.desk = function (ctx, seg, n, t) {
    const x0 = seg.x0;
    const w = seg.w;
    const y = C.DESK_Y;
    const g = ctx.createLinearGradient(0, y, 0, 1000);
    g.addColorStop(0, D.mix('#ffd66b', '#c9a24f', n * 0.5));
    g.addColorStop(1, D.mix('#ffae42', '#b07a2e', n * 0.5));
    ctx.fillStyle = g;
    ctx.fillRect(x0, y, w, 1000 - y);
    ctx.fillStyle = '#ff8f3d';
    ctx.fillRect(x0, y, w, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x0, y + 22, w, 3);
    for (let lx = Math.floor(x0 / 46) * 46 + 23; lx < x0 + w; lx += 46) {
      const i = Math.round((lx - 23) / 46);
      const on = Math.sin(t * 2.3 + i * 1.7) > 0.25;
      D.circle(ctx, lx, y + 11, 5.5, on ? TT.LANES[((i % 4) + 4) % 4].color : 'rgba(0,0,0,0.2)');
    }
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    ctx.fillRect(x0, 982, w, 18);

    for (const set of W.sets) {
      if (set.seg !== seg.i) continue;
      const first = set.buttons[0];
      const last = set.buttons[set.buttons.length - 1];
      D.rr(ctx, first.x - first.r - 30, 772, last.x - first.x + first.r + last.r + 60, 208, 34);
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.fill();
      for (const b of set.buttons) button(ctx, b, t);
      for (const b of set.extra) button(ctx, b, t);
      if (set.gauge) gauge(ctx, set.gauge, t);
      if (set.lever) lever(ctx, set.lever);
    }
  };
})();
