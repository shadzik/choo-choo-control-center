/* Choo-Choo Control Center — draws the world part of one screen (sky, tracks, stations, trains). */
(function () {
  'use strict';
  const TT = window.TT;
  const W = TT.world;
  const C = TT.C;
  const D = TT.draw;
  const TAU = Math.PI * 2;
  const R = (TT.render = {});

  /* Which train should the status board / button light show for a lane? */
  W.laneStatus = function (lane) {
    let best = null;
    let pri = -1;
    let count = 0;
    const nStops = W.laneStops[lane].length;
    for (const t of W.trains) {
      if (t.lane !== lane) continue;
      count++;
      const p = t.state === 'shunt' ? 5 : t.state === 'ready' ? 4 : t.state === 'dwell' ? 3 : t.stopIdx < nStops ? 2 : 1;
      if (p > pri || (p === pri && t.s > best.s)) {
        pri = p;
        best = t;
      }
    }
    const kind = best ? ['', 'gone', 'coming', 'station', 'leaving', 'shunt'][pri] : 'sleep';
    return { kind, train: best, count };
  };

  function hash(n) {
    const s = Math.sin(n * 12.9898) * 43758.5453;
    return s - Math.floor(s);
  }

  /* ---------- sky & scenery ---------- */
  function sky(ctx, x0, x1, n, t) {
    const g = ctx.createLinearGradient(0, 0, 0, C.TRACK_TOP);
    g.addColorStop(0, D.mix('#74cdfd', '#16204f', n));
    g.addColorStop(1, D.mix('#d6f6ff', '#39408c', n));
    ctx.fillStyle = g;
    ctx.fillRect(x0, 0, x1 - x0, C.TRACK_TOP + 1);
    if (n > 0.03) {
      ctx.globalAlpha = n;
      for (let sx = Math.floor(x0 / 70) * 70; sx < x1; sx += 70) {
        const h = hash(sx);
        const tw = 0.5 + 0.5 * Math.sin(t * 3 + sx);
        D.circle(ctx, sx + h * 50, 8 + hash(sx + 7) * 150, 1.4 + tw * 1.6, '#fff8c4');
      }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(255,255,255,' + (0.95 - 0.65 * n).toFixed(3) + ')';
    for (const c of W.clouds) {
      if (c.x + c.s * 2.5 > x0 && c.x - c.s * 2 < x1) D.cloud(ctx, c.x, c.y + 70, c.s);
    }
  }

  function hills(ctx, x0, x1, n) {
    const layers = [
      [150, 20, 0.004, '#a8e890', '#2d5440'],
      [176, 10, 0.009, '#8fdc74', '#24463a']
    ];
    for (const L of layers) {
      ctx.fillStyle = D.mix(L[3], L[4], n);
      ctx.beginPath();
      ctx.moveTo(x0 - 40, C.TRACK_TOP + 1);
      for (let x = Math.floor(x0 / 40) * 40 - 40; x <= x1 + 40; x += 40) {
        ctx.lineTo(x, L[0] - L[1] * Math.sin(x * L[2]) - L[1] * 0.6 * Math.sin(x * L[2] * 2.7 + 1));
      }
      ctx.lineTo(x1 + 40, C.TRACK_TOP + 1);
      ctx.closePath();
      ctx.fill();
    }
    for (const tr of W.trees) {
      if (tr.x > x0 - 60 && tr.x < x1 + 60) D.tree(ctx, tr.x, 192 + (tr.v % 2) * 4, tr.s, tr.v);
    }
  }

  function building(ctx, st, n) {
    const now = new Date();
    ctx.save();
    ctx.translate(st.cx, C.TRACK_TOP);
    if (st.wig > 0) {
      const s = Math.sin(W.time * 28) * 0.06 * st.wig;
      ctx.scale(1 + s, 1 - s);
    }
    D.rr(ctx, -150, -60, 300, 62, 10);
    ctx.fillStyle = '#fff4d6';
    ctx.fill();
    ctx.strokeStyle = '#e8c98f';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.moveTo(-172, -56);
    ctx.lineTo(-128, -88);
    ctx.lineTo(128, -88);
    ctx.lineTo(172, -56);
    ctx.closePath();
    ctx.fill();
    for (let sx = -164; sx <= 164; sx += 16) {
      ctx.beginPath();
      ctx.arc(sx, -56, 8, 0, Math.PI);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.moveTo(-158, -66);
    ctx.lineTo(158, -66);
    ctx.moveTo(-144, -76);
    ctx.lineTo(144, -76);
    ctx.stroke();
    // clock with the real time
    D.circle(ctx, 0, -72, 15, '#ffffff');
    ctx.strokeStyle = '#3a3360';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -72, 15, 0, TAU);
    ctx.stroke();
    const mA = ((now.getMinutes() + now.getSeconds() / 60) / 60) * TAU - Math.PI / 2;
    const hA = (((now.getHours() % 12) + now.getMinutes() / 60) / 12) * TAU - Math.PI / 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -72);
    ctx.lineTo(Math.cos(hA) * 7, -72 + Math.sin(hA) * 7);
    ctx.moveTo(0, -72);
    ctx.lineTo(Math.cos(mA) * 11, -72 + Math.sin(mA) * 11);
    ctx.stroke();
    // windows with flower boxes
    const winC = D.mix('#bfe8ff', '#ffe68f', n);
    const flowers = ['#ff5a6e', '#ffd23f', '#a35bff'];
    for (const wx of [-118, -74, 74, 118]) {
      D.rr(ctx, wx - 15, -48, 30, 28, 9);
      ctx.fillStyle = winC;
      ctx.fill();
      ctx.strokeStyle = '#e8c98f';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx, -48);
      ctx.lineTo(wx, -20);
      ctx.moveTo(wx - 15, -34);
      ctx.lineTo(wx + 15, -34);
      ctx.stroke();
      D.rr(ctx, wx - 17, -18, 34, 8, 3);
      ctx.fillStyle = '#20c06a';
      ctx.fill();
      flowers.forEach((f, i) => D.circle(ctx, wx - 10 + i * 10, -19, 4, f));
    }
    // door
    D.rr(ctx, -22, -48, 44, 48, 14);
    ctx.fillStyle = '#8b5cf6';
    ctx.fill();
    D.circle(ctx, 0, -35, 7, winC);
    D.circle(ctx, 12, -20, 3, '#ffd23f');
    ctx.restore();
  }

  /* ---------- tracks ---------- */
  function lanes(ctx, x0, x1) {
    ctx.fillStyle = '#b5ec8a';
    ctx.fillRect(x0, C.TRACK_TOP, x1 - x0, C.DESK_Y - C.TRACK_TOP);
    const sx0 = Math.floor(x0 / 34) * 34;
    for (let l = 0; l < 4; l++) {
      const y = C.LANE_Y[l];
      const L = TT.LANES[l];
      ctx.fillStyle = l % 2 ? '#aee67f' : '#bdf294';
      ctx.fillRect(x0, y - C.BAND, x1 - x0, C.BAND * 2);
      ctx.globalAlpha = 0.13 + W.laneFlash[l] * 0.3;
      ctx.fillStyle = L.color;
      ctx.fillRect(x0, y - C.BAND, x1 - x0, C.BAND * 2);
      ctx.globalAlpha = 1;
      // little flowers in the grass
      for (let fx = Math.floor(x0 / 90) * 90; fx < x1; fx += 90) {
        const h = hash(fx + l * 1000);
        if (h < 0.55) continue;
        const px = fx + h * 60;
        const py = y - C.BAND + 8 + hash(fx * 3 + l) * 14;
        D.circle(ctx, px, py, 3.5, h > 0.8 ? '#ffffff' : '#ffe066');
      }
      // gravel, sleepers, rail
      ctx.fillStyle = '#ddd6c4';
      ctx.fillRect(x0, y + C.RAIL + 2, x1 - x0, 16);
      ctx.fillStyle = '#a87b55';
      for (let x = sx0; x < x1 + 34; x += 34) ctx.fillRect(x - 7, y + C.RAIL + 4, 14, 11);
      ctx.fillStyle = '#7d84a8';
      ctx.fillRect(x0, y + C.RAIL - 1, x1 - x0, 7);
      ctx.fillStyle = '#d0d4ea';
      ctx.fillRect(x0, y + C.RAIL - 1, x1 - x0, 2);
      // schematic control-room line with direction arrows
      const sy = y + 57;
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, sy);
      ctx.lineTo(x1, sy);
      ctx.stroke();
      const dir = C.LANE_DIR[l];
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (let ax = Math.floor(x0 / 160) * 160 + 80; ax < x1 + 160; ax += 160) {
        ctx.beginPath();
        ctx.moveTo(ax + dir * 7, sy);
        ctx.lineTo(ax - dir * 5, sy - 6);
        ctx.lineTo(ax - dir * 5, sy + 6);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function platforms(ctx, st) {
    const a = st.cx - W.plat / 2;
    const w = W.plat;
    for (let l = 0; l < 4; l++) {
      const y = C.LANE_Y[l];
      const L = TT.LANES[l];
      ctx.fillStyle = '#c9cde3';
      for (let px = a + 40; px < a + w - 20; px += 150) ctx.fillRect(px - 3, y - 52, 6, 62);
      D.rr(ctx, a + 10, y - 66, w - 20, 15, 7);
      ctx.fillStyle = L.color;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (let sx = a + 24; sx < a + w - 16; sx += 24) {
        ctx.beginPath();
        ctx.arc(sx, y - 51, 7, 0, Math.PI);
        ctx.fill();
      }
      D.rr(ctx, a, y + C.PLATFORM_Y, w, C.RAIL - C.PLATFORM_Y, 4);
      ctx.fillStyle = '#ebe7f5';
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(a + 4, y + C.PLATFORM_Y, w - 8, 5);
      D.circle(ctx, st.cx, y - 58, 14, '#ffffff');
      D.shapePath(ctx, L.shape, st.cx, y - 58, 9);
      ctx.fillStyle = L.color;
      ctx.fill();
    }
  }

  function signals(ctx, st, si, t) {
    for (let l = 0; l < 4; l++) {
      const dir = C.LANE_DIR[l];
      const stop = W.laneStops[l].find((s) => s.st === si);
      if (!stop) continue;
      let exit = 'red';
      for (const tr of W.trains) {
        if (tr.lane !== l || tr.lastStop !== si) continue;
        if (tr.state === 'ready') exit = 'yellow';
        else if (tr.state === 'run' && tr.departT > 0 && exit === 'red') exit = 'green';
      }
      const home = W.platformBusy(l, stop.s, null) ? 'red' : 'green';
      const y = C.LANE_Y[l];
      D.signal(ctx, W.sToX(dir, stop.s - W.plat / 2 - C.SIGNAL_OFF), y, home, t);
      D.signal(ctx, W.sToX(dir, stop.s + W.plat / 2 + C.SIGNAL_OFF), y, exit, t);
    }
  }

  /* Lit-up track on the schematic line: where each train is, plus the route set ahead of a leaving train. */
  function occupancy(ctx, x0, x1, t) {
    ctx.lineCap = 'round';
    for (const tr of W.trains) {
      const a = W.headX(tr);
      const b = W.tailX(tr);
      const lo = Math.min(a, b) - 14;
      const hi = Math.max(a, b) + 14;
      if (hi < x0 || lo > x1) continue;
      const L = TT.LANES[tr.lane];
      const sy = C.LANE_Y[tr.lane] + 57;
      ctx.strokeStyle = L.color;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(lo, sy);
      ctx.lineTo(hi, sy);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lo + 4, sy - 2);
      ctx.lineTo(hi - 4, sy - 2);
      ctx.stroke();
      if (tr.state === 'ready' || tr.departT > 0) {
        ctx.strokeStyle = '#2ee66b';
        ctx.lineWidth = 7;
        ctx.setLineDash([16, 14]);
        ctx.lineDashOffset = -W.time * 60;
        ctx.beginPath();
        ctx.moveTo(a + tr.dir * 22, sy);
        ctx.lineTo(a + tr.dir * 420, sy);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  function wagonOccupancy(ctx, x0, x1) {
    ctx.lineCap = 'round';
    for (const w of W.wagons) {
      const a = W.sToX(w.dir, w.s);
      const b = W.sToX(w.dir, w.s - w.L);
      const lo = Math.min(a, b) - 8;
      const hi = Math.max(a, b) + 8;
      if (hi < x0 || lo > x1) continue;
      ctx.strokeStyle = TT.LANES[w.lane].color;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(lo, C.LANE_Y[w.lane] + 57);
      ctx.lineTo(hi, C.LANE_Y[w.lane] + 57);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawWagon(ctx, w, x0, x1, n) {
    const a = W.sToX(w.dir, w.s);
    const b = W.sToX(w.dir, w.s - w.L);
    if (Math.max(a, b) < x0 - 40 || Math.min(a, b) > x1 + 40) return;
    ctx.save();
    ctx.translate(a, C.LANE_Y[w.lane] + C.RAIL - Math.sin(w.hop * Math.PI) * 12);
    ctx.scale(w.dir * C.TS, C.TS);
    D.wagon(ctx, w, n);
    ctx.restore();
  }

  function drawTrain(ctx, tr, x0, x1, n) {
    const a = W.headX(tr);
    const b = W.tailX(tr);
    if (Math.max(a, b) < x0 - 40 || Math.min(a, b) > x1 + 40) return;
    const hopY = -Math.sin(tr.hop * Math.PI) * 22;
    const bob = tr.v > 1 ? Math.sin(W.time * 18 + tr.id) * 0.8 : 0;
    ctx.save();
    ctx.translate(a, C.LANE_Y[tr.lane] + C.RAIL + hopY + bob);
    ctx.scale(tr.dir * C.TS, C.TS);
    D.train(ctx, tr, n);
    ctx.restore();
  }

  /* Grassy hills with tunnels at the two far ends of the whole railway. */
  function tunnels(ctx, x0, x1, n) {
    const ends = [];
    if (x0 < 140) ends.push([0, 1]);
    if (x1 > W.width - 140) ends.push([W.width, -1]);
    for (const e of ends) {
      const xe = e[0];
      const side = e[1];
      for (let l = 0; l < 4; l++) {
        const y = C.LANE_Y[l];
        ctx.beginPath();
        ctx.moveTo(xe, y + 52);
        ctx.lineTo(xe, y - 104);
        ctx.lineTo(xe + side * 62, y - 104);
        ctx.quadraticCurveTo(xe + side * 124, y - 104, xe + side * 128, y + 52);
        ctx.closePath();
        ctx.fillStyle = D.mix('#5cc94e', '#2f6a3d', n);
        ctx.fill();
        ctx.strokeStyle = D.mix('#3fa63a', '#24502f', n);
        ctx.lineWidth = 4;
        ctx.stroke();
        D.circle(ctx, xe + side * 40, y - 20, 25, '#ffffff');
        D.shapePath(ctx, TT.LANES[l].shape, xe + side * 40, y - 20, 15);
        ctx.fillStyle = TT.LANES[l].color;
        ctx.fill();
      }
    }
  }

  function smoke(ctx, x0, x1) {
    for (const p of W.smoke) {
      if (p.x < x0 - 40 || p.x > x1 + 40) continue;
      ctx.globalAlpha = Math.max(0, (p.life / p.max) * 0.8);
      D.circle(ctx, p.x, p.y, p.r, '#ffffff');
    }
    ctx.globalAlpha = 1;
  }

  function effects(ctx, x0, x1) {
    for (const p of W.fx) {
      if (p.x < x0 - 60 || p.x > x1 + 60) continue;
      ctx.globalAlpha = Math.max(0, Math.min(1, (p.life / p.max) * 1.6));
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2 + 7 * (p.life / p.max);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.stroke();
      } else if (p.kind === 'note') {
        D.note(ctx, p.x, p.y, p.size * 1.3, p.color);
      } else if (p.kind === 'confetti') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.25, p.size, p.size * 0.5);
        ctx.restore();
      } else {
        const kind = p.kind === 'shape' ? p.shape : p.kind;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.kind === 'heart' ? Math.sin(p.rot) * 0.3 : p.rot);
        D.shapePath(ctx, kind, 0, 0, p.size);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- one full screen ---------- */
  R.view = function (v) {
    const seg = v.seg;
    if (!seg || !v.ctx) return;
    const ctx = v.ctx;
    const k = v.dpr * v.scale;
    ctx.setTransform(k, 0, 0, k, -seg.x0 * k, 0);
    const x0 = seg.x0;
    const x1 = seg.x0 + seg.w;
    const n = W.night;
    const t = W.time;
    const vis = (st) => st.cx + W.plat / 2 + 220 > x0 && st.cx - W.plat / 2 - 220 < x1;

    sky(ctx, x0, x1, n, t);
    hills(ctx, x0, x1, n);
    for (const st of W.stations) if (vis(st)) building(ctx, st, n);
    lanes(ctx, x0, x1);
    for (const st of W.stations) if (vis(st)) platforms(ctx, st);
    // waiting people stand on the platform behind the track…
    for (const p of W.people) if (p.state === 'wait' && p.x > x0 - 30 && p.x < x1 + 30) D.person(ctx, p, t);
    if (n > 0.01) {
      ctx.fillStyle = 'rgba(15,20,60,' + (0.38 * n).toFixed(3) + ')';
      ctx.fillRect(x0, 0, x1 - x0, C.DESK_Y);
    }
    W.stations.forEach((st, si) => {
      if (vis(st)) signals(ctx, st, si, t);
    });
    occupancy(ctx, x0, x1, t);
    wagonOccupancy(ctx, x0, x1);
    for (const w of W.wagons) drawWagon(ctx, w, x0, x1, n);
    for (const tr of W.trains) drawTrain(ctx, tr, x0, x1, n);
    // …people getting on or off are in front, so you can see them
    for (const p of W.people) if (p.state !== 'wait' && p.x > x0 - 30 && p.x < x1 + 30) D.person(ctx, p, t);
    tunnels(ctx, x0, x1, n);
    smoke(ctx, x0, x1);
    TT.hud.header(ctx, seg, n, t);
    TT.hud.desk(ctx, seg, n, t);
    effects(ctx, x0, x1);
  };
})();
