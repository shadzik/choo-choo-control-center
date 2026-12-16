/* Choo-Choo Control Center — what happens when a little finger taps something. Every tap does something. */
(function () {
  'use strict';
  const TT = window.TT;
  const W = TT.world;
  const C = TT.C;
  const { rand, randInt, pick } = TT.util;
  const TAU = Math.PI * 2;
  const RAINBOW = ['#ff5a6e', '#ffb300', '#ffe066', '#20c06a', '#3d8bff', '#a35bff', '#ff7eb6'];

  /* ---------- effects ---------- */
  W.burst = function (x, y, kind, o) {
    o = o || {};
    if (W.fx.length > 450) W.fx.splice(0, W.fx.length - 450);
    if (kind === 'ring') {
      W.fx.push({ kind: 'ring', x, y, vx: 0, vy: 0, g: 0, life: 0.5, max: 0.5, size: o.size || 16, grow: o.grow || 240, rot: 0, vr: 0, color: o.color || '#ffffff' });
      return;
    }
    const n = o.n || 8;
    const colors = o.colors || RAINBOW;
    const life = o.life || 0.9;
    for (let i = 0; i < n; i++) {
      const a = o.up ? rand(-Math.PI * 0.85, -Math.PI * 0.15) : rand(0, TAU);
      const sp = rand(o.spMin || 120, o.spMax || 320);
      W.fx.push({
        kind,
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        g: o.g !== undefined ? o.g : 420,
        life: life * rand(0.8, 1.2),
        max: life * 1.2,
        size: rand(10, 17) * (o.scale || 1),
        rot: rand(0, TAU),
        vr: rand(-6, 6),
        color: pick(colors),
        shape: o.shape
      });
    }
  };

  function tapFx(x, y, color) {
    W.burst(x, y, 'ring', { color: color || '#ffffff' });
    W.burst(x, y, 'star', { n: 6, spMin: 90, spMax: 240, life: 0.7 });
  }

  /* ---------- actions ---------- */
  W.tootTrain = function (t) {
    t.toot = 1;
    t.hop = 1;
    TT.audio.toot(t.type);
    const top = W.trainTop(t);
    W.burst(top.x, top.y, 'note', { n: 3, up: true, g: -40, spMin: 60, spMax: 130, life: 1.3, colors: [TT.LANES[t.lane].color, '#ffb300', '#3d8bff'] });
  };

  W.laneAction = function (lane) {
    W.laneFlash[lane] = 1;
    TT.audio.boop(lane);
    if (W.laneCool[lane] > 0) return;
    W.laneCool[lane] = 0.25;

    // 1) A train resting at a station? Off it goes!
    let best = null;
    for (const t of W.trains) {
      if (t.lane === lane && t.state === 'dwell' && t.dwellAge > 1.0 && (!best || t.dwellAge > best.dwellAge)) best = t;
    }
    if (best) {
      W.makeReady(best);
      best.hop = 1;
      const top = W.trainTop(best);
      W.burst(top.x, top.y + 40, 'shape', { n: 6, shape: TT.LANES[lane].shape, colors: [TT.LANES[lane].color], up: true });
      return;
    }
    // 2) Room for a new train? Here it comes!
    if (W.canSpawn(lane)) {
      W.spawn(lane);
      TT.audio.dingDong();
      return;
    }
    // 3) Otherwise: toot-toot!
    let tt = null;
    for (const t of W.trains) if (t.lane === lane && (!tt || t.toot < tt.toot)) tt = t;
    if (tt) W.tootTrain(tt);
  };

  W.tapTrain = function (t) {
    W.laneFlash[t.lane] = 1;
    if (t.state === 'dwell' && t.dwellAge > 0.6) W.makeReady(t);
    W.tootTrain(t);
    const top = W.trainTop(t);
    W.burst(top.x, top.y + 30, 'heart', { n: 7, up: true, colors: ['#ff5a6e', '#ff7eb6', '#ffb3c7'] });
  };

  W.hornAll = function () {
    TT.audio.horn(1);
    if (!W.trains.length) {
      W.laneAction(randInt(0, 3));
      return;
    }
    for (const t of W.trains) {
      t.toot = 1;
      t.hop = 1;
      const top = W.trainTop(t);
      W.burst(top.x, top.y, 'note', { n: 2, up: true, g: -40, spMin: 60, spMax: 130, life: 1.3 });
    }
    for (const w of W.wagons) w.hop = 1;
  };

  W.tapStation = function (si) {
    const st = W.stations[si];
    st.wig = 1;
    TT.audio.dingDong();
    for (const p of W.people) if (p.st === si && p.state === 'wait') p.jump = 1.5;
    W.burst(st.cx, 150, 'confetti', { n: 18, up: true, spMin: 150, spMax: 380 });
  };

  W.tapSun = function () {
    W.sunSpinV = 9;
    W.sunGiggle = 1.2;
    TT.audio.giggle();
  };

  W.toggleNight = function () {
    W.nightTarget = W.nightTarget > 0.5 ? 0 : 1;
    TT.audio.clunk();
  };

  W.tapGauge = function (g) {
    g.kick = 1;
    TT.audio.boing();
  };

  function segAt(x) {
    for (const s of W.segs) if (x >= s.x0 && x < s.x0 + s.w) return s;
    return W.segs[W.segs.length - 1];
  }

  /* ---------- desk buttons (shared by taps and the keyboard) ---------- */
  const BUTTON_COL = { horn: '#ffb300', uncouple: '#ff6fb1', couple: '#00b8c4' };

  /* What a desk button does. Runs once per press, however many desks show that button. */
  function buttonAction(kind, lane) {
    if (kind === 'horn') W.hornAll();
    else if (kind === 'uncouple') W.uncouple();
    else if (kind === 'couple') W.couple();
    else W.laneAction(lane);
  }

  /* The button bounces and rings. A finger tap also throws sparkles; a key press keeps it to the ring. */
  function buttonFx(b, full) {
    const col = b.kind === 'lane' ? TT.LANES[b.lane].color : BUTTON_COL[b.kind];
    b.press = 1;
    W.burst(b.x, b.y, 'ring', { size: b.r, grow: 200, color: col });
    if (!full) return;
    if (b.kind === 'horn') W.burst(b.x, b.y - b.r, 'note', { n: 5, up: true, g: -60, life: 1.2 });
    else if (b.kind === 'lane') W.burst(b.x, b.y, 'shape', { n: 8, shape: TT.LANES[b.lane].shape, colors: [col], up: true, g: 500 });
    else W.burst(b.x, b.y - b.r * 0.5, 'star', { n: 8, up: true, colors: [col, '#ffe066', '#ffffff'] });
  }

  /* x, y in world units. */
  W.tap = function (x, y) {
    if (!W.segs.length) return;

    // ----- control desk -----
    if (y >= C.DESK_Y) {
      for (const set of W.sets) {
        for (const b of set.buttons) {
          const dx = x - b.x;
          const dy = y - b.y;
          if (dx * dx + dy * dy <= (b.r + 14) * (b.r + 14)) {
            buttonAction(b.kind, b.lane);
            buttonFx(b, true);
            return;
          }
        }
        for (const b of set.extra) {
          if (Math.hypot(x - b.x, y - b.y) <= b.r + 14) {
            buttonAction(b.kind, b.lane);
            buttonFx(b, true);
            return;
          }
        }
        const g = set.gauge;
        if (g && Math.hypot(x - g.x, y - g.y + 20) < g.r + 24) {
          W.tapGauge(g);
          tapFx(x, y);
          return;
        }
        const lv = set.lever;
        if (lv && Math.abs(x - lv.x) < 92 && y > 785) {
          W.toggleNight();
          tapFx(x, y, '#ffe066');
          return;
        }
      }
      tapFx(x, y);
      W.laneAction(randInt(0, 3));
      return;
    }

    // ----- header: status cards and the sun -----
    if (y < C.HEADER_H) {
      const hd = segAt(x).header;
      tapFx(x, y);
      if (Math.hypot(x - hd.sun.x, y - hd.sun.y) < hd.sun.r * 1.8) {
        W.tapSun();
        return;
      }
      for (let i = 0; i < 4; i++) {
        const c = hd.cards[i];
        if (x >= c.x && x <= c.x + c.w) {
          W.laneAction(i);
          return;
        }
      }
      TT.audio.sparkle();
      W.laneAction(randInt(0, 3));
      return;
    }

    // ----- a train itself -----
    for (const t of W.trains) {
      const ly = C.LANE_Y[t.lane];
      if (y < ly - 85 || y > ly + 42) continue;
      const a = W.headX(t);
      const b = W.tailX(t);
      if (x >= Math.min(a, b) - 10 && x <= Math.max(a, b) + 10) {
        tapFx(x, y, TT.LANES[t.lane].color);
        W.tapTrain(t);
        return;
      }
    }

    // ----- a loose wagon -----
    for (const w of W.wagons) {
      const ly = C.LANE_Y[w.lane];
      if (y < ly - 85 || y > ly + 42) continue;
      const a = W.sToX(w.dir, w.s);
      const b = W.sToX(w.dir, w.s - w.L);
      if (x >= Math.min(a, b) - 10 && x <= Math.max(a, b) + 10) {
        tapFx(x, y, w.color);
        w.hop = 1;
        TT.audio.clank();
        W.burst(x, ly - 50, 'heart', { n: 5, up: true, colors: ['#ff5a6e', '#ff7eb6', '#ffb3c7'] });
        return;
      }
    }

    // ----- station buildings / sky strip -----
    if (y < C.TRACK_TOP) {
      tapFx(x, y);
      for (let i = 0; i < W.stations.length; i++) {
        if (Math.abs(x - W.stations[i].cx) < 175) {
          W.tapStation(i);
          return;
        }
      }
      W.laneAction(0);
      return;
    }

    // ----- a lane -----
    const lane = Math.max(0, Math.min(3, Math.floor((y - C.TRACK_TOP) / (2 * C.BAND))));
    tapFx(x, y, TT.LANES[lane].color);
    W.laneAction(lane);
  };

  /* ---------- keyboard mashing ----------
     Space / Enter = music horn, U = uncouple, C = couple (always).
     Any other key usually sends its own lane's train, but now and then it plays
     the music horn or starts a shunting show instead, so a child bashing the
     keyboard gets to see everything the desk can do. */
  const KEY_CHANCE = { horn: 0.12, uncouple: 0.08, couple: 0.08 };
  const KEY_SHOW_REST = 5; // s of plain traffic after a keyboard show of the same kind
  const showBusyAt = { uncouple: -1e9, couple: -1e9 };

  /* May a random key start this show now? Only one at a time per kind, with a short breather in between. */
  function keyShowFree(mode) {
    if (W.shuntActive(mode) || W.shuntQueued(mode)) {
      showBusyAt[mode] = W.time;
      return false;
    }
    return W.time - showBusyAt[mode] >= KEY_SHOW_REST;
  }

  function keyKind(code) {
    if (code === 'Space' || code === 'Enter') return 'horn';
    if (code === 'KeyU') return 'uncouple';
    if (code === 'KeyC') return 'couple';
    const r = Math.random();
    if (r < KEY_CHANCE.horn) return 'horn';
    if (r < KEY_CHANCE.horn + KEY_CHANCE.uncouple) return keyShowFree('uncouple') ? 'uncouple' : 'lane';
    if (r < KEY_CHANCE.horn + KEY_CHANCE.uncouple + KEY_CHANCE.couple) return keyShowFree('couple') ? 'couple' : 'lane';
    return 'lane';
  }

  W.key = function (code) {
    const kind = keyKind(code);
    let lane = -1;
    if (kind === 'lane') {
      let h = 0;
      for (let i = 0; i < code.length; i++) h = (h * 31 + code.charCodeAt(i)) >>> 0;
      lane = h % 4;
    }
    buttonAction(kind, lane);
    // light up the matching button on every desk, so the child sees which one "they pressed"
    for (const set of W.sets) {
      for (const b of set.buttons) if (b.kind === kind && (kind !== 'lane' || b.lane === lane)) buttonFx(b, false);
      for (const b of set.extra) if (b.kind === kind) buttonFx(b, false);
    }
  };
})();
