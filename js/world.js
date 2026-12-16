/* Choo-Choo Control Center — the simulation: layout, trains, stations, signals, passengers. */
(function () {
  'use strict';
  const TT = window.TT;

  /* World units: every screen is 1000 units tall; its width in units follows its aspect ratio. */
  const LANE_Y = [262, 392, 522, 652];
  const LANE_DIR = [1, -1, 1, -1];
  const BAND = 65;
  const HEADER_H = 96;
  const TRACK_TOP = LANE_Y[0] - BAND;
  const TRACK_BOTTOM = LANE_Y[3] + BAND;
  const DESK_Y = 742;
  const RAIL = 34;
  const TS = 1.12;
  const LOCO = 170;
  const CAR = 120;
  const GAP = 10;
  const VMAX = 250;
  const ACC = 110;
  const DEC = 130;
  const FOLLOW_GAP = 70;
  const SIGNAL_OFF = 26;
  const PLATFORM_Y = 10;

  TT.C = { LANE_Y, LANE_DIR, BAND, HEADER_H, TRACK_TOP, TRACK_BOTTOM, DESK_Y, RAIL, TS, LOCO, CAR, GAP, VMAX, SIGNAL_OFF, PLATFORM_Y };

  TT.LANES = [
    { color: '#ff5a6e', dark: '#d93a52', light: '#ffd6dc', shape: 'heart' },
    { color: '#3d8bff', dark: '#2563d6', light: '#d2e4ff', shape: 'star' },
    { color: '#20c06a', dark: '#12924c', light: '#cdf5de', shape: 'circle' },
    { color: '#a35bff', dark: '#7a35d6', light: '#e8d9ff', shape: 'diamond' }
  ];
  const CAR_COLORS = ['#ffcf3f', '#ff8a3d', '#4fd1ff', '#ff7eb6', '#7be35a', '#b48cff', '#ffe066', '#5ee0c0'];
  TT.CAR_COLORS = CAR_COLORS;
  const TYPES = ['steam', 'diesel', 'bullet'];
  const SHIRTS = ['#ff5a6e', '#3d8bff', '#20c06a', '#ffb300', '#a35bff', '#ff7eb6', '#00c2d1'];
  const HATS = [null, null, null, '#ff5a6e', '#3d8bff', '#ffd23f'];

  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  TT.util = { rand, randInt, pick };

  const W = (TT.world = {
    segs: [],
    width: 1,
    stations: [],
    sets: [],
    laneStops: [[], [], [], []],
    plat: 680,
    laneCap: 2,
    trains: [],
    wagons: [],
    uncouplePending: false,
    couplePending: false,
    people: [],
    fx: [],
    smoke: [],
    clouds: [],
    trees: [],
    time: 0,
    night: 0,
    nightTarget: 0,
    nextId: 1,
    autoT: 1,
    laneFlash: [0, 0, 0, 0],
    laneCool: [0, 0, 0, 0],
    sunSpin: 0,
    sunSpinV: 0,
    sunGiggle: 0
  });

  W.sToX = (dir, s) => (dir > 0 ? s : W.width - s);
  W.headX = (t) => W.sToX(t.dir, t.s);
  W.tailX = (t) => W.sToX(t.dir, t.s - t.L);

  /* ---------- layout ---------- */
  function headerLayout(seg) {
    const x0 = seg.x0;
    const w = seg.w;
    const clockW = w >= 1150 ? 190 : 0;
    const left = x0 + 18 + (clockW ? clockW + 16 : 0);
    const right = x0 + w - 170;
    const cw = Math.max(40, (right - left - 3 * 14) / 4);
    const cards = [];
    for (let i = 0; i < 4; i++) cards.push({ x: left + i * (cw + 14), w: cw });
    return {
      clock: clockW ? { x: x0 + 18, w: clockW } : null,
      cards,
      y: 12,
      h: 74,
      sun: { x: x0 + w - 100, y: 50, r: 30 }
    };
  }

  function makeSet(cx, span, seg) {
    const sp = Math.min(185, span / 5.6);
    const R = Math.min(70, sp * 0.38);
    const order = [0, 1, -1, 2, 3]; // -1 = the big "toot-toot" button in the middle
    const buttons = order.map((lane, i) => ({
      kind: lane < 0 ? 'horn' : 'lane',
      lane,
      x: cx + (i - 2) * sp,
      y: 885,
      r: lane < 0 ? R * 1.15 : R,
      press: 0
    }));
    // Extra controls go in 190-unit slots beside the big buttons, most important first:
    // uncouple (right), couple (left), day/night lever (far right), gauge (far left).
    const half = 2 * sp + R + 12;
    const SLOT = 190;
    const slots = Math.max(0, Math.floor((span / 2 - half - 10) / SLOT));
    const slotX = (side, k) => cx + side * (half + 10 + SLOT / 2 + k * SLOT);
    const br = Math.min(62, R * 0.9);
    const set = { cx, seg, buttons, extra: [], gauge: null, lever: null };
    if (slots >= 1) {
      set.extra.push({ kind: 'uncouple', lane: -1, x: slotX(1, 0), y: 885, r: br, press: 0 });
      set.extra.push({ kind: 'couple', lane: -1, x: slotX(-1, 0), y: 885, r: br, press: 0 });
    }
    if (slots >= 2) {
      set.lever = { x: slotX(1, 1), y: 935, a: 0 };
      set.gauge = { x: slotX(-1, 1), y: 912, r: 66, val: 0, kick: 0 };
    }
    return set;
  }

  /* segWidths: width (in units) of every screen, in left-to-right order. */
  W.layout = function (segWidths) {
    let x = 0;
    W.segs = segWidths.map((w, i) => {
      const s = { i, x0: x, w };
      x += w;
      return s;
    });
    W.width = Math.max(1, x);
    W.stations = [];
    W.sets = [];
    let minSpan = Infinity;
    for (const s of W.segs) {
      s.header = headerLayout(s);
      const n = Math.max(1, Math.round(s.w / 1800));
      const span = s.w / n;
      minSpan = Math.min(minSpan, span);
      for (let k = 0; k < n; k++) {
        const cx = s.x0 + span * (k + 0.5);
        W.stations.push({ cx, seg: s.i, wig: 0, spawnT: [rand(0, 2), rand(0, 2), rand(0, 2), rand(0, 2)] });
        W.sets.push(makeSet(cx, span, s.i));
      }
    }
    W.plat = Math.max(220, Math.min(680, minSpan * 0.62));
    W.laneCap = W.stations.length + 1;
    for (let l = 0; l < 4; l++) {
      const dir = LANE_DIR[l];
      W.laneStops[l] = W.stations
        .map((st, idx) => ({ st: idx, s: dir > 0 ? st.cx : W.width - st.cx }))
        .sort((a, b) => a.s - b.s);
    }
    W.clouds = [];
    const nc = Math.max(3, Math.round(W.width / 420));
    for (let i = 0; i < nc; i++) W.clouds.push({ x: rand(0, W.width), y: rand(30, 78), s: rand(15, 26), v: rand(5, 13) });
    W.trees = [];
    for (let tx = rand(20, 80); tx < W.width; tx += rand(110, 220)) W.trees.push({ x: tx, s: rand(26, 40), v: randInt(0, 5) });
    W.trains = [];
    W.wagons = [];
    W.uncouplePending = false;
    W.couplePending = false;
    W.people = [];
    W.fx = [];
    W.smoke = [];
    W.autoT = 0.6;
  };

  /* ---------- trains ---------- */
  function makeTrain(lane, light) {
    const maxLen = W.plat - 30;
    let nCars = light ? 0 : randInt(1, 3);
    while (nCars > 0 && (LOCO + nCars * (CAR + GAP)) * TS > maxLen) nCars--;
    const c0 = randInt(0, CAR_COLORS.length - 1);
    const cars = [];
    for (let i = 0; i < nCars; i++) cars.push(CAR_COLORS[(c0 + i * 3) % CAR_COLORS.length]);
    return {
      id: W.nextId++,
      lane,
      dir: LANE_DIR[lane],
      type: pick(TYPES),
      cars,
      L: (LOCO + nCars * (CAR + GAP)) * TS,
      s: 0,
      v: VMAX * 0.85,
      vmul: rand(0.9, 1.08),
      state: 'run',
      stopIdx: 0,
      lastStop: -1,
      dwellT: 0,
      dwellAge: 0,
      readyT: 0,
      departT: 0,
      dist: rand(0, 100),
      hop: 0,
      toot: 0,
      blink: 0,
      blinkT: rand(1, 4),
      pax: randInt(0, nCars * 3),
      maxPax: nCars * 3,
      smokeT: 0,
      shunt: null,
      wantsWagons: !!light,
      wantsUncouple: false,
      gone: false
    };
  }

  W.countLane = function (lane) {
    let n = 0;
    for (const t of W.trains) if (t.lane === lane) n++;
    return n;
  };

  /* A new train may enter only when the lane entrance is clear and the lane is not full. */
  W.canSpawn = function (lane) {
    let n = 0;
    for (const t of W.trains) {
      if (t.lane !== lane) continue;
      n++;
      // keep the track behind a shunting engine, or a lone engine on its way to get wagons, clear
      if (t.s - t.L < 150 || t.state === 'shunt' || t.wantsWagons || t.wantsUncouple) return false;
    }
    for (const w of W.wagons) if (w.lane === lane) return false;
    return n < W.laneCap;
  };

  /* light = a lone engine (no wagons) that would like some wagons at the next station. */
  W.spawn = function (lane, light) {
    const t = makeTrain(lane, light);
    W.trains.push(t);
    return t;
  };

  function trainAhead(t) {
    let best = null;
    for (const o of W.trains) {
      if (o !== t && o.lane === t.lane && o.s > t.s && (!best || o.s < best.s)) best = o;
    }
    return best;
  }

  W.platformBusy = function (lane, centerS, self) {
    const a = centerS - W.plat / 2;
    const b = centerS + W.plat / 2;
    for (const o of W.trains) {
      if (o !== self && o.lane === lane && o.s > a && o.s - o.L < b) return true;
    }
    for (const w of W.wagons) {
      if (w.lane === lane && w.s > a && w.s - w.L < b) return true;
    }
    return false;
  };

  /* Where passengers get on/off: the middle of a carriage (or the cab when there are no carriages). */
  W.doorXs = function (t) {
    const xs = [];
    if (!t.cars.length) xs.push(W.sToX(t.dir, t.s - (LOCO - 40) * TS));
    for (let i = 0; i < t.cars.length; i++) {
      xs.push(W.sToX(t.dir, t.s - (LOCO + GAP + i * (CAR + GAP) + CAR / 2) * TS));
    }
    return xs;
  };

  function nearest(xs, x) {
    let best = xs[0];
    for (const v of xs) if (Math.abs(v - x) < Math.abs(best - x)) best = v;
    return best;
  }

  /* Chimney top / front lamp positions in world units (used for smoke and effects). */
  W.trainTop = function (t) {
    const hopY = -Math.sin(t.hop * Math.PI) * 22;
    return {
      x: W.sToX(t.dir, t.s - 42 * TS),
      y: LANE_Y[t.lane] + RAIL - 104 * TS + hopY
    };
  };

  function arrive(t, stop) {
    t.state = 'dwell';
    t.dwellAge = 0;
    t.dwellT = rand(6, 9.5);
    t.lastStop = stop.st;
    TT.audio.chime();
    const doors = W.doorXs(t);
    const off = Math.min(t.pax, randInt(0, 2));
    for (let i = 0; i < off; i++) {
      const dx = pick(doors);
      const p = addPerson(t.lane, stop.st, dx, 'alight');
      p.tx = dx + (Math.random() < 0.5 ? -1 : 1) * rand(50, 120);
    }
    t.pax -= off;
    if (t.maxPax > 0) {
      for (const p of W.people) {
        if (p.lane === t.lane && p.st === stop.st && p.state === 'wait') W.sendToDoor(p, t, doors);
      }
    }
    W.afterArrive(t); // maybe a shunting show (js/shunt.js)
  }

  /* A passenger walks to the nearest door of train t, then hops in. */
  W.sendToDoor = function (p, t, doors) {
    p.state = 'board';
    p.train = t;
    p.tx = nearest(doors, p.x);
    p.wave = false;
  };

  W.makeReady = function (t) {
    if (t.state !== 'dwell') return false;
    t.state = 'ready';
    t.readyT = 2.0;
    TT.audio.bell();
    for (let i = W.people.length - 1; i >= 0; i--) {
      const p = W.people[i];
      if ((p.state === 'board' || p.state === 'enter') && p.train === t) {
        t.pax = Math.min(t.maxPax, t.pax + 1);
        W.people.splice(i, 1);
      }
    }
    return true;
  };

  function depart(t) {
    t.state = 'run';
    t.stopIdx++;
    t.departT = 2.6;
    t.v = 0;
    t.toot = 1;
    TT.audio.toot(t.type);
    if (t.type === 'steam') {
      TT.audio.chuff();
      const top = W.trainTop(t);
      for (let i = 0; i < 6; i++) puff(top.x, top.y, 1.4);
    }
  }

  function puff(x, y, big) {
    if (W.smoke.length > 260) return;
    W.smoke.push({ x: x + rand(-6, 6), y, vx: rand(-14, 14), vy: rand(-48, -28) * big, r: rand(8, 12) * big, life: 1.7, max: 1.7 });
  }

  function updateTrain(t, dt) {
    const stops = W.laneStops[t.lane];
    t.hop = Math.max(0, t.hop - dt * 2.2);
    t.toot = Math.max(0, t.toot - dt * 1.6);
    t.departT = Math.max(0, t.departT - dt);
    t.blinkT -= dt;
    if (t.blinkT <= 0) {
      t.blink = 1;
      t.blinkT = rand(2, 5);
    }
    t.blink = Math.max(0, t.blink - dt * 7);

    if (t.state === 'dwell') {
      t.dwellAge += dt;
      t.dwellT -= dt;
      if (t.dwellT <= 0) W.makeReady(t);
    } else if (t.state === 'ready') {
      t.readyT -= dt;
      if (t.readyT <= 0) depart(t);
    } else if (t.state === 'shunt') {
      W.updateShunt(t, dt);
    }

    if (t.state === 'run') {
      const next = t.stopIdx < stops.length ? stops[t.stopIdx] : null;
      let limit = Infinity;
      let atStop = false;
      if (next) {
        limit = next.s + t.L / 2;
        atStop = true;
      }
      const a = trainAhead(t);
      if (a) {
        const l2 = a.s - a.L - FOLLOW_GAP;
        if (l2 < limit) {
          limit = l2;
          atStop = false;
        }
      }
      if (next) {
        const pStart = next.s - W.plat / 2;
        if (t.s <= pStart && W.platformBusy(t.lane, next.s, t)) {
          const l3 = pStart - SIGNAL_OFF;
          if (l3 < limit) {
            limit = l3;
            atStop = false;
          }
        }
      }
      const dist = limit - t.s;
      const vCap = dist > 0 ? Math.sqrt(2 * DEC * dist) : 0;
      const target = Math.min(VMAX * t.vmul, vCap);
      if (t.v < target) t.v = Math.min(target, t.v + ACC * dt);
      else t.v = Math.max(target, t.v - DEC * 2.5 * dt);
      let ds = t.v * dt;
      if (ds > dist) ds = Math.max(0, dist);
      t.s += ds;
      t.dist += ds;
      if (dist <= 0) t.v = 0;
      if (atStop && limit - t.s < 0.5 && t.v < 8) {
        t.s = limit;
        t.v = 0;
        arrive(t, next);
      } else if (!next && t.s - t.L > W.width + 40) {
        t.gone = true;
      }
    }

    if (t.type === 'steam') {
      const rate = t.state === 'run' ? 0.35 + (t.v / VMAX) * 2.4 : t.state === 'ready' ? 2.2 : 0.35;
      t.smokeT -= dt * rate;
      if (t.smokeT <= 0) {
        t.smokeT = 0.22;
        const top = W.trainTop(t);
        puff(top.x, top.y, t.state === 'ready' ? 1.2 : 1);
      }
    }
  }

  /* ---------- passengers ---------- */
  function addPerson(lane, st, x, state) {
    const p = {
      lane,
      st,
      x,
      y: LANE_Y[lane] + PLATFORM_Y,
      tx: x,
      state,
      scale: state === 'wait' ? 0 : 1,
      alpha: 1,
      shirt: pick(SHIRTS),
      skin: pick(TT.draw.SKIN),
      hair: pick(TT.draw.HAIR),
      hat: pick(HATS),
      phase: rand(0, 6.28),
      walking: false,
      wave: false,
      jump: 0,
      train: null,
      hopT: 1,
      enterT: 0,
      y0: 0,
      y1: 0
    };
    if (state === 'alight') {
      // steps out of the door, hops down in front of the train
      p.y0 = LANE_Y[lane] - 4;
      p.y1 = LANE_Y[lane] + 44;
      p.y = p.y0;
      p.hopT = 0;
    }
    W.people.push(p);
    return p;
  }
  W.addPerson = addPerson;

  function walk(p, dt, speed) {
    const d = p.tx - p.x;
    const step = speed * dt;
    p.walking = Math.abs(d) > 1;
    if (Math.abs(d) <= step) {
      p.x = p.tx;
      return true;
    }
    p.x += Math.sign(d) * step;
    return false;
  }

  function updatePeople(dt) {
    const coming = new Set();
    const dwelling = new Set();
    for (const t of W.trains) {
      const stops = W.laneStops[t.lane];
      if (t.state === 'run' && t.stopIdx < stops.length) coming.add(t.lane * 100 + stops[t.stopIdx].st);
      if (t.state !== 'run') dwelling.add(t.lane * 100 + t.lastStop);
    }
    const waiting = new Map();
    for (let i = W.people.length - 1; i >= 0; i--) {
      const p = W.people[i];
      p.jump = Math.max(0, p.jump - dt);
      if (p.state !== 'enter') p.scale = Math.min(1, p.scale + dt * 4);
      if (p.state === 'wait') {
        p.scale = Math.min(1, p.scale + dt * 4);
        p.walking = false;
        p.wave = coming.has(p.lane * 100 + p.st);
        const k = p.lane * 100 + p.st;
        waiting.set(k, (waiting.get(k) || 0) + 1);
      } else if (p.state === 'board') {
        const t = p.train;
        if (!t || t.gone || t.state === 'run') {
          W.people.splice(i, 1);
          continue;
        }
        if (walk(p, dt, 150)) {
          p.state = 'enter';
          p.enterT = 0;
          p.y0 = p.y;
          p.walking = false;
        }
      } else if (p.state === 'enter') {
        // hops up through the door and disappears inside
        p.enterT = Math.min(1, p.enterT + dt * 3);
        const e = p.enterT;
        p.y = p.y0 - Math.sin(e * Math.PI * 0.5) * 34;
        p.scale = 1 - 0.45 * e;
        p.alpha = 1 - e;
        if (e >= 1) {
          const t = p.train;
          if (t && !t.gone) t.pax = Math.min(t.maxPax, t.pax + 1);
          TT.audio.pop();
          W.people.splice(i, 1);
        }
      } else if (p.state === 'alight') {
        if (p.hopT < 1) {
          p.hopT = Math.min(1, p.hopT + dt * 2.2);
          const e = p.hopT;
          p.y = p.y0 + (p.y1 - p.y0) * e - Math.sin(Math.PI * e) * 22;
          p.walking = false;
        } else if (walk(p, dt, 120)) {
          p.state = 'leave';
          p.wave = true;
          p.tx = p.x + (p.x < W.stations[p.st].cx ? -1 : 1) * 160;
        }
      } else {
        walk(p, dt, 110);
        p.alpha -= dt * 1.1;
        if (p.alpha <= 0) W.people.splice(i, 1);
      }
    }
    W.stations.forEach((st, si) => {
      for (let l = 0; l < 4; l++) {
        st.spawnT[l] -= dt;
        if (st.spawnT[l] > 0) continue;
        st.spawnT[l] = rand(2.5, 6);
        const k = l * 100 + si;
        if ((waiting.get(k) || 0) < 3 && !dwelling.has(k)) {
          addPerson(l, si, st.cx + rand(-0.38, 0.38) * W.plat, 'wait');
        }
      }
    });
  }

  /* ---------- particles ---------- */
  function stepParticles(arr, dt) {
    let j = 0;
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      if (p.g) p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.vr) p.rot += p.vr * dt;
      if (p.grow) p.size += p.grow * dt;
      if (p.r !== undefined) p.r += dt * 16;
      arr[j++] = p;
    }
    arr.length = j;
  }

  /* ---------- main update ---------- */
  W.update = function (dt) {
    W.time += dt;
    const nd = W.nightTarget - W.night;
    W.night += Math.sign(nd) * Math.min(Math.abs(nd), dt * 0.6);
    W.sunSpin += W.sunSpinV * dt;
    W.sunSpinV *= Math.exp(-dt * 1.8);
    W.sunGiggle = Math.max(0, W.sunGiggle - dt);
    for (let l = 0; l < 4; l++) {
      W.laneFlash[l] = Math.max(0, W.laneFlash[l] - dt * 2.5);
      W.laneCool[l] = Math.max(0, W.laneCool[l] - dt);
    }
    for (const st of W.stations) st.wig = Math.max(0, st.wig - dt * 1.4);

    let moving = 0;
    for (const t of W.trains) moving += t.v / VMAX;
    const activity = W.trains.length ? moving / W.trains.length : 0;
    for (const set of W.sets) {
      for (const b of set.buttons) b.press = Math.max(0, b.press - dt * 4);
      for (const b of set.extra) b.press = Math.max(0, b.press - dt * 4);
      if (set.gauge) {
        const g = set.gauge;
        g.kick = Math.max(0, g.kick - dt * 0.7);
        const target = Math.min(1, activity * 0.85 + g.kick);
        g.val += (target - g.val) * Math.min(1, dt * 4);
      }
      if (set.lever) set.lever.a += (W.nightTarget - set.lever.a) * Math.min(1, dt * 10);
    }

    for (const t of W.trains) updateTrain(t, dt);
    if (W.trains.some((t) => t.gone)) W.trains = W.trains.filter((t) => !t.gone);
    W.updateWagons(dt);
    W.shuntTick();

    updatePeople(dt);
    stepParticles(W.smoke, dt);
    stepParticles(W.fx, dt);

    for (const c of W.clouds) {
      c.x += c.v * dt;
      if (c.x > W.width + 120) c.x = -120;
    }

    // "Couple" was pressed while no track was free: send a lone engine as soon as one is.
    if (W.couplePending) {
      const free = [0, 1, 2, 3].filter((l) => W.canSpawn(l));
      if (free.length) {
        W.spawn(pick(free), true);
        W.couplePending = false;
      }
    }

    // Autopilot keeps the world alive even when nobody is tapping.
    W.autoT -= dt;
    if (W.autoT <= 0) {
      W.autoT = rand(2.5, 5);
      const want = Math.min(4 * W.laneCap - 1, Math.max(3, Math.round(W.stations.length * 2.5)));
      if (W.trains.length < want) {
        const cands = [0, 1, 2, 3].filter((l) => W.canSpawn(l));
        if (cands.length) {
          let min = Infinity;
          for (const l of cands) min = Math.min(min, W.countLane(l));
          W.spawn(pick(cands.filter((l) => W.countLane(l) === min)), Math.random() < 0.12);
        }
      }
    }
  };
})();
