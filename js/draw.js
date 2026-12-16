/* Choo-Choo Control Center — drawing helpers (all sizes are in "units": the screen is 1000 units tall). */
(function () {
  'use strict';
  const TT = window.TT;
  const D = (TT.draw = {});
  const TAU = Math.PI * 2;

  /* ---------- colour helpers ---------- */
  const rgbCache = new Map();
  function toRGB(hex) {
    let v = rgbCache.get(hex);
    if (!v) {
      const n = parseInt(hex.slice(1), 16);
      v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      rgbCache.set(hex, v);
    }
    return v;
  }
  const shadeCache = new Map();
  /* amt < 0 darkens, amt > 0 lightens (range -1..1). */
  D.shade = function (hex, amt) {
    const key = hex + amt;
    let s = shadeCache.get(key);
    if (!s) {
      const c = toRGB(hex).slice();
      for (let i = 0; i < 3; i++) c[i] = amt < 0 ? c[i] * (1 + amt) : c[i] + (255 - c[i]) * amt;
      s = 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';
      shadeCache.set(key, s);
    }
    return s;
  };
  D.mix = function (hexA, hexB, t) {
    const a = toRGB(hexA);
    const b = toRGB(hexB);
    const k = Math.max(0, Math.min(1, t));
    return 'rgb(' + ((a[0] + (b[0] - a[0]) * k) | 0) + ',' + ((a[1] + (b[1] - a[1]) * k) | 0) + ',' + ((a[2] + (b[2] - a[2]) * k) | 0) + ')';
  };

  /* ---------- basic shapes ---------- */
  D.rr = function (ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  D.circle = function (ctx, x, y, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  };

  /* Lane symbols: heart, star, circle, diamond — easy for little ones to recognise. */
  D.shapePath = function (ctx, kind, x, y, s) {
    ctx.beginPath();
    if (kind === 'heart') {
      ctx.moveTo(x, y + s * 0.9);
      ctx.bezierCurveTo(x - s * 1.25, y + s * 0.05, x - s * 0.95, y - s * 1.0, x, y - s * 0.42);
      ctx.bezierCurveTo(x + s * 0.95, y - s * 1.0, x + s * 1.25, y + s * 0.05, x, y + s * 0.9);
    } else if (kind === 'star') {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? s * 0.46 : s;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r * 1.02 + s * 0.08;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
    } else if (kind === 'diamond') {
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s * 0.8, y);
      ctx.lineTo(x, y + s);
      ctx.lineTo(x - s * 0.8, y);
    } else {
      ctx.arc(x, y, s * 0.8, 0, TAU);
    }
    ctx.closePath();
  };

  D.note = function (ctx, x, y, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.42, s * 0.32, -0.45, 0, TAU);
    ctx.fill();
    ctx.fillRect(x + s * 0.28, y - s * 1.35, s * 0.14, s * 1.35);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.42, y - s * 1.35);
    ctx.quadraticCurveTo(x + s * 0.95, y - s * 1.05, x + s * 0.75, y - s * 0.55);
    ctx.quadraticCurveTo(x + s * 0.72, y - s * 0.95, x + s * 0.42, y - s * 1.0);
    ctx.closePath();
    ctx.fill();
  };

  /* ---------- faces ---------- */
  D.eyes = function (ctx, x, y, s, blink) {
    const ry = s * 0.36 * (1 - 0.88 * blink);
    for (const ex of [x - s * 0.42, x + s * 0.42]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, y, s * 0.3, ry, 0, 0, TAU);
      ctx.fill();
      if (blink < 0.5) {
        ctx.fillStyle = '#2a2340';
        ctx.beginPath();
        ctx.arc(ex + s * 0.09, y + s * 0.05, s * 0.17, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + s * 0.15, y - s * 0.03, s * 0.06, 0, TAU);
        ctx.fill();
      }
    }
  };

  D.smile = function (ctx, x, y, s, open) {
    ctx.fillStyle = 'rgba(255,110,150,0.6)';
    ctx.beginPath();
    ctx.arc(x - s * 0.78, y - s * 0.12, s * 0.17, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + s * 0.78, y - s * 0.12, s * 0.17, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#3a2340';
    ctx.lineWidth = s * 0.11;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (open > 0.05) {
      ctx.fillStyle = '#7a2340';
      ctx.beginPath();
      ctx.moveTo(x - s * 0.4, y - s * 0.1);
      ctx.quadraticCurveTo(x, y + s * (0.3 + 0.45 * open), x + s * 0.4, y - s * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y - s * 0.32, s * 0.4, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
  };

  /* ---------- trains ---------- */
  D.wheel = function (ctx, x, y, r, ang) {
    D.circle(ctx, x, y, r, '#3b3b55');
    D.circle(ctx, x, y, r * 0.64, '#a3a9c9');
    ctx.strokeStyle = '#3b3b55';
    ctx.lineWidth = r * 0.2;
    ctx.lineCap = 'round';
    const c = Math.cos(ang) * r * 0.58;
    const s = Math.sin(ang) * r * 0.58;
    ctx.beginPath();
    ctx.moveTo(x + c, y + s);
    ctx.lineTo(x - c, y - s);
    ctx.moveTo(x - s, y + c);
    ctx.lineTo(x + s, y - c);
    ctx.stroke();
    D.circle(ctx, x, y, r * 0.22, '#ffd23f');
  };

  const OUTLINE = 'rgba(40,30,70,0.22)';
  const SKIN = ['#ffd7b5', '#f1c27d', '#c68642', '#8d5524', '#ffe0c4'];
  const HAIR = ['#3b2a20', '#f4c430', '#a0522d', '#222222', '#ff8c42', '#6b4f3a'];
  D.SKIN = SKIN;
  D.HAIR = HAIR;

  function fillStroke(ctx, fill) {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  }

  function head(ctx, x, y, r, seed) {
    D.circle(ctx, x, y, r, SKIN[seed % SKIN.length]);
    ctx.fillStyle = HAIR[(seed * 7 + 3) % HAIR.length];
    ctx.beginPath();
    ctx.arc(x, y - r * 0.15, r * 1.02, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath();
    ctx.fill();
    D.circle(ctx, x - r * 0.35, y + r * 0.05, r * 0.14, '#2a2340');
    D.circle(ctx, x + r * 0.35, y + r * 0.05, r * 0.14, '#2a2340');
    ctx.strokeStyle = '#2a2340';
    ctx.lineWidth = r * 0.14;
    ctx.beginPath();
    ctx.arc(x, y + r * 0.2, r * 0.38, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }

  function car(ctx, x0, color, carIdx, t, ang, win) {
    const w = TT.C.CAR;
    D.rr(ctx, x0, -70, w, 56, 12);
    fillStroke(ctx, color);
    D.rr(ctx, x0 + 3, -27, w - 6, 11, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    ctx.fill();
    D.rr(ctx, x0 + 4, -80, w - 8, 14, 7);
    ctx.fillStyle = D.shade(color, -0.25);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(x0 + 4, -33, w - 8, 4);
    const inCar = Math.max(0, Math.min(3, t.pax - carIdx * 3));
    for (let k = 0; k < 3; k++) {
      const wx = x0 + 11 + k * 36;
      D.rr(ctx, wx, -61, 26, 25, 7);
      ctx.fillStyle = win;
      ctx.fill();
      if (k < inCar) head(ctx, wx + 13, -45, 7, t.id * 5 + carIdx * 3 + k);
    }
    D.wheel(ctx, x0 + 24, -10, 10, ang);
    D.wheel(ctx, x0 + w - 24, -10, 10, ang + 1);
  }

  function steam(ctx, t, col, dark, ang, win) {
    ctx.fillStyle = '#3b3b55';
    D.rr(ctx, -172, -26, 168, 12, 5);
    ctx.fill();
    // cab
    D.rr(ctx, -170, -90, 60, 72, 8);
    fillStroke(ctx, col);
    D.rr(ctx, -178, -100, 74, 14, 7);
    ctx.fillStyle = dark;
    ctx.fill();
    D.rr(ctx, -160, -82, 38, 28, 7);
    ctx.fillStyle = win;
    ctx.fill();
    head(ctx, -141, -64, 9, t.id * 3 + 1);
    ctx.fillStyle = '#3d5afe';
    ctx.beginPath();
    ctx.arc(-141, -68, 9.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-141, -70, 14, 3.5);
    // boiler
    D.rr(ctx, -116, -68, 106, 50, 22);
    fillStroke(ctx, col);
    ctx.save();
    D.rr(ctx, -116, -68, 106, 50, 22);
    ctx.clip();
    ctx.fillStyle = dark;
    ctx.fillRect(-102, -68, 6, 50);
    ctx.fillRect(-34, -68, 6, 50);
    ctx.restore();
    // smokebox, chimney, dome, lamp
    ctx.fillStyle = '#4a4a66';
    D.rr(ctx, -22, -70, 18, 54, 7);
    ctx.fill();
    D.rr(ctx, -50, -94, 16, 32, 3);
    ctx.fill();
    D.rr(ctx, -56, -104, 28, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(-82, -68, 11, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    D.rr(ctx, -15, -84, 12, 12, 4);
    ctx.fillStyle = '#ffe066';
    ctx.fill();
    // cow-catcher
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.moveTo(-18, -26);
    ctx.lineTo(4, -2);
    ctx.lineTo(-18, -2);
    ctx.closePath();
    ctx.fill();
    // face
    D.eyes(ctx, -66, -50, 20, t.blink);
    D.smile(ctx, -66, -31, 20, t.toot);
    // wheels + rod
    const a = (ang * 10) / 14;
    D.wheel(ctx, -150, -10, 10, ang);
    D.wheel(ctx, -96, -14, 14, a);
    D.wheel(ctx, -60, -14, 14, a + 0.6);
    D.wheel(ctx, -28, -9, 9, (ang * 10) / 9);
    const ox = Math.cos(a) * 7;
    const oy = Math.sin(a) * 7;
    ctx.strokeStyle = '#d0d4ea';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-96 + ox, -14 + oy);
    ctx.lineTo(-60 + ox, -14 + oy);
    ctx.stroke();
  }

  function diesel(ctx, t, col, dark, ang, win) {
    ctx.fillStyle = '#4a4a66';
    D.rr(ctx, -162, -24, 56, 9, 4);
    ctx.fill();
    D.rr(ctx, -70, -24, 56, 9, 4);
    ctx.fill();
    D.rr(ctx, -170, -88, 166, 68, 16);
    fillStroke(ctx, col);
    D.rr(ctx, -158, -98, 124, 14, 7);
    ctx.fillStyle = dark;
    ctx.fill();
    D.rr(ctx, -64, -106, 22, 10, 4);
    ctx.fillStyle = '#c9cde3';
    ctx.fill();
    ctx.save();
    D.rr(ctx, -170, -88, 166, 68, 16);
    ctx.clip();
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(-170, -48, 170, 8);
    ctx.restore();
    // engine grille
    D.rr(ctx, -152, -78, 52, 24, 6);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.moveTo(-144 + i * 12, -74);
      ctx.lineTo(-144 + i * 12, -58);
    }
    ctx.stroke();
    // windshield with eyes
    D.rr(ctx, -56, -82, 44, 30, 9);
    ctx.fillStyle = '#2b3a67';
    ctx.fill();
    D.eyes(ctx, -34, -67, 18, t.blink);
    D.smile(ctx, -34, -29, 17, t.toot);
    D.circle(ctx, -9, -30, 5, '#ffe066');
    for (const wx of [-146, -120, -56, -30]) D.wheel(ctx, wx, -10, 10, ang + wx);
  }

  function bulletBody(ctx) {
    ctx.beginPath();
    ctx.moveTo(-170, -72);
    ctx.quadraticCurveTo(-170, -86, -156, -86);
    ctx.lineTo(-92, -86);
    ctx.bezierCurveTo(-40, -86, -6, -58, 2, -28);
    ctx.quadraticCurveTo(4, -18, -6, -18);
    ctx.lineTo(-162, -18);
    ctx.quadraticCurveTo(-170, -18, -170, -26);
    ctx.closePath();
  }

  function bullet(ctx, t, col, dark, ang, win) {
    bulletBody(ctx);
    fillStroke(ctx, col);
    ctx.save();
    bulletBody(ctx);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-170, -44, 180, 9);
    ctx.fillStyle = dark;
    ctx.fillRect(-170, -27, 180, 9);
    ctx.restore();
    // windshield with eyes
    ctx.beginPath();
    ctx.moveTo(-84, -80);
    ctx.quadraticCurveTo(-44, -81, -18, -54);
    ctx.lineTo(-60, -52);
    ctx.quadraticCurveTo(-84, -52, -84, -64);
    ctx.closePath();
    ctx.fillStyle = '#2b3a67';
    ctx.fill();
    D.eyes(ctx, -60, -66, 15, t.blink);
    D.smile(ctx, -28, -33, 14, t.toot);
    for (let k = 0; k < 3; k++) {
      D.rr(ctx, -158 + k * 22, -76, 16, 15, 5);
      ctx.fillStyle = win;
      ctx.fill();
    }
    D.circle(ctx, -6, -31, 4, '#ffe066');
    for (const wx of [-150, -126, -56, -32]) D.wheel(ctx, wx, -10, 10, ang + wx);
  }

  /* Draws a train in local coords: head at x=0, rail top at y=0, facing +x. */
  D.train = function (ctx, t, night) {
    const C = TT.C;
    const lane = TT.LANES[t.lane];
    const ang = t.dist / (10 * C.TS);
    const win = D.mix('#d9f3ff', '#ffe68f', night);
    for (let i = 0; i < t.cars.length; i++) {
      const xr = -(C.LOCO + C.GAP + i * (C.CAR + C.GAP));
      ctx.fillStyle = '#4a4a66';
      ctx.fillRect(xr - 2, -28, C.GAP + 4, 6);
      car(ctx, xr - C.CAR, t.cars[i], i, t, ang, win);
    }
    if (!t.cars.length) {
      ctx.fillStyle = '#4a4a66'; // open coupling hook at the back of a lone engine
      ctx.fillRect(-C.LOCO - 7, -28, 9, 6);
    }
    if (t.type === 'steam') steam(ctx, t, lane.color, lane.dark, ang, win);
    else if (t.type === 'bullet') bullet(ctx, t, lane.color, lane.dark, ang, win);
    else diesel(ctx, t, lane.color, lane.dark, ang, win);

    if (night > 0.05) {
      const g = ctx.createLinearGradient(0, 0, 240, 0);
      g.addColorStop(0, 'rgba(255,240,160,0.75)');
      g.addColorStop(1, 'rgba(255,240,160,0)');
      ctx.save();
      ctx.globalAlpha = night * 0.7;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-4, -36);
      ctx.lineTo(240, -80);
      ctx.lineTo(240, 6);
      ctx.lineTo(-4, -22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  };

  /* A loose wagon in local coords: front end at x=0, rail top at y=0, facing +x. */
  D.wagon = function (ctx, w, night) {
    const C = TT.C;
    const win = D.mix('#d9f3ff', '#ffe68f', night);
    ctx.fillStyle = '#4a4a66';
    ctx.fillRect(-1, -28, C.GAP / 2 + 2, 6);
    ctx.fillRect(-C.CAR - C.GAP / 2 - 1, -28, C.GAP / 2 + 2, 6);
    car(ctx, -C.CAR, w.color, 0, w, w.dist / (10 * C.TS), win);
  };

  /* ---------- people, signals, scenery ---------- */
  D.person = function (ctx, p, time) {
    if (p.scale <= 0.02 || p.alpha <= 0.02) return;
    const bob = p.walking
      ? Math.abs(Math.sin(time * 12 + p.phase)) * 3
      : Math.max(0, Math.sin(time * 3 + p.phase)) * (p.jump > 0 ? 10 : 1.5);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    ctx.translate(p.x, p.y - bob);
    ctx.scale(p.scale, p.scale);
    ctx.fillStyle = '#4a4a66';
    ctx.fillRect(-6, -10, 4, 10);
    ctx.fillRect(2, -10, 4, 10);
    D.rr(ctx, -10, -32, 20, 24, 8);
    ctx.fillStyle = p.shirt;
    ctx.fill();
    if (p.wave) {
      ctx.strokeStyle = p.shirt;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      const a = -1.2 + Math.sin(time * 14 + p.phase) * 0.5;
      ctx.beginPath();
      ctx.moveTo(8, -26);
      ctx.lineTo(8 + Math.cos(a) * 14, -26 + Math.sin(a) * 14);
      ctx.stroke();
    }
    D.circle(ctx, 0, -41, 10, p.skin);
    ctx.fillStyle = p.hat || p.hair;
    ctx.beginPath();
    ctx.arc(0, -43, 10.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    if (p.hat) {
      D.rr(ctx, -3, -46, 16, 4, 2);
      ctx.fill();
    }
    D.circle(ctx, -3.5, -40, 1.7, '#2a2340');
    D.circle(ctx, 3.5, -40, 1.7, '#2a2340');
    ctx.strokeStyle = '#2a2340';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -38.5, 4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  };

  const LIGHTS = [
    ['red', '#ff3b3b', '#5a2630', -61],
    ['yellow', '#ffd23f', '#5a4a26', -44],
    ['green', '#2ee66b', '#1f4a33', -27]
  ];
  /* y = lane centre line. state: 'red' | 'yellow' | 'green' */
  D.signal = function (ctx, x, y, state, time) {
    ctx.fillStyle = '#5a5f7a';
    ctx.fillRect(x - 3, y - 16, 6, 50);
    D.rr(ctx, x - 9, y + 27, 18, 8, 3);
    ctx.fill();
    D.rr(ctx, x - 15, y - 76, 30, 64, 13);
    ctx.fillStyle = '#2f3350';
    ctx.fill();
    for (const L of LIGHTS) {
      let lit = state === L[0];
      if (lit && L[0] === 'yellow') lit = (time * 3) % 1 < 0.6;
      const ly = y + L[3];
      if (lit) {
        ctx.globalAlpha = 0.35;
        D.circle(ctx, x, ly, 15, L[1]);
        ctx.globalAlpha = 1;
      }
      D.circle(ctx, x, ly, 7.5, lit ? L[1] : L[2]);
      if (lit) D.circle(ctx, x - 2.5, ly - 2.5, 2.2, 'rgba(255,255,255,0.8)');
    }
  };

  D.cloud = function (ctx, x, y, s) {
    ctx.beginPath();
    ctx.arc(x, y, s, 0, TAU);
    ctx.moveTo(x - s * 0.2, y + s * 0.25);
    ctx.arc(x - s * 0.9, y + s * 0.25, s * 0.7, 0, TAU);
    ctx.moveTo(x + s * 1.7, y + s * 0.2);
    ctx.arc(x + s * 0.95, y + s * 0.2, s * 0.75, 0, TAU);
    ctx.moveTo(x + s * 0.9, y - s * 0.45);
    ctx.arc(x + s * 0.3, y - s * 0.45, s * 0.6, 0, TAU);
    ctx.fill();
  };

  D.tree = function (ctx, x, y, s, variant) {
    ctx.fillStyle = '#9a6b45';
    ctx.fillRect(x - s * 0.12, y - s * 0.9, s * 0.24, s * 0.9);
    const g = variant % 2 ? '#3fbf5f' : '#57cc6e';
    D.circle(ctx, x, y - s * 1.15, s * 0.6, g);
    D.circle(ctx, x - s * 0.38, y - s * 0.9, s * 0.42, g);
    D.circle(ctx, x + s * 0.4, y - s * 0.92, s * 0.44, g);
    if (variant % 3 === 0) {
      D.circle(ctx, x - s * 0.2, y - s * 1.2, s * 0.08, '#ff5a6e');
      D.circle(ctx, x + s * 0.25, y - s * 0.95, s * 0.08, '#ff5a6e');
      D.circle(ctx, x + s * 0.05, y - s * 0.75, s * 0.08, '#ff5a6e');
    }
  };

  D.sun = function (ctx, x, y, r, time, spin, giggle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 0.3 + spin);
    ctx.fillStyle = '#ffb300';
    for (let i = 0; i < 12; i++) {
      ctx.rotate(TAU / 12);
      ctx.beginPath();
      ctx.moveTo(r * 1.08, -r * 0.16);
      ctx.lineTo(r * 1.55, 0);
      ctx.lineTo(r * 1.08, r * 0.16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    D.circle(ctx, x, y, r, '#ffd23f');
    D.eyes(ctx, x, y - r * 0.15, r * 0.55, giggle > 0 ? 0.85 : 0);
    D.smile(ctx, x, y + r * 0.42, r * 0.55, giggle > 0 ? 1 : 0);
  };

  /* Crescent moon (cut out with a clip, so it works on any sky colour). */
  D.moon = function (ctx, x, y, r) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(x - r - 1, y - r - 1, 2 * r + 2, 2 * r + 2);
    ctx.arc(x + r * 0.45, y - r * 0.25, r * 0.85, 0, TAU, true);
    ctx.fillStyle = '#fff6c2';
    ctx.fill();
    ctx.restore();
    D.circle(ctx, x - r * 0.45, y - r * 0.05, r * 0.1, '#2a2340');
    ctx.strokeStyle = '#2a2340';
    ctx.lineWidth = r * 0.07;
    ctx.beginPath();
    ctx.arc(x - r * 0.5, y + r * 0.22, r * 0.2, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  };
})();
