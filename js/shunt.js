/* Choo-Choo Control Center — shunting shows.
   UNCOUPLE: the engine unhooks → everybody gets off → the wagons unhook from each other →
             the wagons roll back into the depot tunnel one by one → the engine leaves on its own.
   COUPLE:   a lone engine waits → wagons roll out of the depot tunnel and hook on one by one →
             people get on → the whole train leaves together.
   Safety: a show only starts when no train is behind the engine on its track, and no new train
   may enter that track until the show is over and every loose wagon is gone. */
(function () {
  'use strict';
  const TT = window.TT;
  const W = TT.world;
  const C = TT.C;
  const { rand, randInt, pick } = TT.util;
  const TS = C.TS;
  const WAGON_V = 170;
  const WAGON_ACC = 95;
  const WAGON_DEC = 150;
  const AUTO_UNCOUPLE = 0.12;
  const AUTO_COUPLE = 0.6;
  const SPARK = ['#ffe066', '#ffb300', '#ffffff'];

  /* Front end (travel coordinate) of carriage i of train t. */
  const carFront = (t, i) => t.s - (C.LOCO + C.GAP + i * (C.CAR + C.GAP)) * TS;
  const hookY = (lane) => C.LANE_Y[lane] + C.RAIL - 25 * TS;

  function clearBehind(t) {
    for (const o of W.trains) if (o !== t && o.lane === t.lane && o.s < t.s) return false;
    for (const w of W.wagons) if (w.lane === t.lane) return false;
    return true;
  }

  function maxCars() {
    let n = 3;
    while (n > 0 && (C.LOCO + n * (C.CAR + C.GAP)) * TS > W.plat - 30) n--;
    return n;
  }

  W.canUncouple = (t) => t.state === 'dwell' && t.cars.length > 0 && clearBehind(t);
  W.canCouple = (t) => t.state === 'dwell' && t.cars.length === 0 && maxCars() > 0 && clearBehind(t);
  W.shuntActive = (mode) => W.trains.some((t) => t.state === 'shunt' && t.shunt && t.shunt.mode === mode);

  function spark(lane, dir, s) {
    const x = W.sToX(dir, s);
    const y = hookY(lane);
    W.burst(x, y, 'ring', { color: '#ffe066', size: 8, grow: 150 });
    W.burst(x, y, 'star', { n: 7, spMin: 80, spMax: 220, life: 0.6, colors: SPARK });
    TT.audio.clank();
  }

  function newWagon(t, color, s) {
    return {
      id: W.nextId++,
      lane: t.lane,
      dir: t.dir,
      color,
      s,
      sTarget: s,
      target: s,
      L: C.CAR * TS,
      v: 0,
      state: 'parked',
      pax: 0,
      dist: t.dist,
      hop: 0,
      gone: false
    };
  }

  /* Moves the engine slowly (forwards or backwards) to its shunting spot. Returns true when there. */
  function creep(t, dt) {
    const d = t.shunt.locoTarget - t.s;
    if (Math.abs(d) < 0.01) return true;
    const ds = Math.sign(d) * Math.min(Math.abs(d), 45 * dt);
    t.s += ds;
    t.dist += ds;
    return Math.abs(t.shunt.locoTarget - t.s) < 0.01;
  }

  function finish(t) {
    t.shunt = null;
    t.state = 'dwell';
    t.dwellAge = 99;
    t.dwellT = 99;
    W.makeReady(t);
  }

  /* ---------- UNCOUPLE ---------- */
  function startUncouple(t) {
    W.uncouplePending = false;
    t.wantsUncouple = false;
    const wagons = t.cars.map((color, i) => newWagon(t, color, carFront(t, i)));
    let pax = t.pax;
    for (const w of wagons) {
      const k = Math.min(3, pax);
      pax -= k;
      w.pax = Math.max(2, k); // every wagon has a few people to wave goodbye
    }
    W.wagons.push(...wagons);
    t.cars = [];
    t.L = C.LOCO * TS;
    t.pax = 0;
    t.maxPax = 0;
    t.state = 'shunt';
    t.shunt = { mode: 'uncouple', phase: 'unhook', time: -0.5, wagons, timer: 0, k: 0, next: wagons.length - 1, locoTarget: t.s + 36, clanked: false };
    for (const p of W.people) {
      if (p.state === 'board' && p.train === t) {
        p.state = 'wait';
        p.train = null;
        p.tx = p.x;
      }
    }
    W.laneFlash[t.lane] = 1;
  }

  function updateUncouple(t, sh, dt) {
    const ws = sh.wagons;
    if (sh.phase === 'unhook') {
      if (sh.time >= 0 && !sh.clanked) {
        sh.clanked = true;
        spark(t.lane, t.dir, t.s - (C.LOCO + C.GAP / 2) * TS);
      }
      if (sh.clanked) creep(t, dt);
      if (sh.time > 1.4) {
        sh.phase = 'unload';
        sh.timer = 0.3;
      }
    } else if (sh.phase === 'unload') {
      sh.timer -= dt;
      if (sh.timer > 0) return;
      const full = ws.filter((w) => w.pax > 0);
      if (full.length) {
        const w = pick(full);
        w.pax--;
        const dx = W.sToX(w.dir, w.s - w.L / 2);
        const p = W.addPerson(w.lane, t.lastStop, dx, 'alight');
        p.tx = dx + (Math.random() < 0.5 ? -1 : 1) * rand(70, 160);
        TT.audio.pop();
        sh.timer = 0.3;
      } else {
        sh.phase = 'split';
        sh.timer = 1.0;
      }
    } else if (sh.phase === 'split') {
      sh.timer -= dt;
      if (sh.timer > 0) return;
      if (sh.k < ws.length - 1) {
        const a = ws[sh.k];
        spark(t.lane, t.dir, a.s - a.L - (C.GAP / 2) * TS);
        for (let j = sh.k + 1; j < ws.length; j++) ws[j].sTarget -= 16;
        sh.k++;
        sh.timer = 0.65;
      } else {
        sh.phase = 'roll';
        sh.timer = 0.4;
      }
    } else if (sh.phase === 'roll') {
      sh.timer -= dt;
      if (sh.timer > 0) return;
      if (sh.next >= 0) {
        ws[sh.next].state = 'rolling'; // the last wagon goes first
        TT.audio.whee();
        sh.next--;
        sh.timer = 0.75;
      } else {
        finish(t); // ding-ding, countdown, and the engine leaves on its own
      }
    }
  }

  /* ---------- COUPLE ---------- */
  function startCouple(t) {
    W.couplePending = false;
    t.wantsWagons = false;
    const nMax = maxCars();
    const n = randInt(Math.max(1, nMax - 1), nMax);
    const stop = W.laneStops[t.lane][t.stopIdx];
    const fullL = (C.LOCO + n * (C.CAR + C.GAP)) * TS;
    t.state = 'shunt';
    t.shunt = { mode: 'couple', phase: 'call', time: 0, n, wagons: [], sent: 0, locoTarget: stop ? stop.s + fullL / 2 : t.s, timer: 0, extra: 0, extraWanted: 0 };
    t.toot = 1;
    TT.audio.toot(t.type);
    W.laneFlash[t.lane] = 1;
  }

  function startBoarding(t, sh) {
    t.cars = sh.wagons.map((w) => w.color);
    t.L = (C.LOCO + sh.n * (C.CAR + C.GAP)) * TS;
    t.maxPax = sh.n * 3;
    t.pax = 0;
    for (const w of sh.wagons) w.gone = true;
    W.wagons = W.wagons.filter((w) => !w.gone);
    const doors = W.doorXs(t);
    let waiting = 0;
    for (const p of W.people) {
      if (p.lane === t.lane && p.st === t.lastStop && p.state === 'wait') {
        W.sendToDoor(p, t, doors);
        waiting++;
      }
    }
    sh.extraWanted = Math.max(1, Math.min(5, t.maxPax - waiting));
    sh.phase = 'board';
    sh.time = 0;
    sh.timer = 0.5;
    TT.audio.chime();
  }

  function updateCouple(t, sh, dt) {
    if (sh.phase === 'call') {
      if (creep(t, dt) && sh.time > 0.8) sh.phase = 'arrive';
    } else if (sh.phase === 'arrive') {
      const last = sh.wagons[sh.wagons.length - 1];
      if (sh.sent < sh.n && (!last || last.s - last.L > 40)) {
        const w = newWagon(t, pick(TT.CAR_COLORS), 0);
        w.state = 'incoming';
        w.v = WAGON_V * 0.8;
        w.target = carFront(t, sh.sent);
        sh.wagons.push(w);
        W.wagons.push(w);
        sh.sent++;
        TT.audio.whee();
      }
      if (sh.sent === sh.n && sh.wagons.every((w) => w.state === 'coupled')) startBoarding(t, sh);
    } else if (sh.phase === 'board') {
      sh.timer -= dt;
      if (sh.extra < sh.extraWanted && sh.timer <= 0) {
        const st = W.stations[t.lastStop];
        const p = W.addPerson(t.lane, t.lastStop, st.cx + rand(-0.42, 0.42) * W.plat, 'wait');
        W.sendToDoor(p, t, W.doorXs(t));
        sh.extra++;
        sh.timer = 0.4;
      }
      const busy = W.people.some((p) => p.train === t && (p.state === 'board' || p.state === 'enter'));
      if ((!busy && sh.extra >= sh.extraWanted && sh.time > 1.2) || sh.time > 12) finish(t); // everyone leaves together
    }
  }

  W.updateShunt = function (t, dt) {
    const sh = t.shunt;
    if (!sh) {
      t.state = 'dwell';
      return;
    }
    sh.time += dt;
    if (sh.mode === 'uncouple') updateUncouple(t, sh, dt);
    else updateCouple(t, sh, dt);
  };

  /* ---------- loose wagons ---------- */
  W.updateWagons = function (dt) {
    if (!W.wagons.length) return;
    for (const w of W.wagons) {
      w.hop = Math.max(0, w.hop - dt * 2.2);
      if (w.state === 'parked') {
        const ds = (w.sTarget - w.s) * Math.min(1, dt * 8);
        w.s += ds;
        w.dist += ds;
      } else if (w.state === 'rolling') {
        // backwards to the depot tunnel, never bumping the wagon already on its way
        let room = Infinity;
        for (const o of W.wagons) if (o !== w && o.lane === w.lane && o.s < w.s) room = Math.min(room, w.s - w.L - o.s - 18);
        const vCap = room > 0 ? Math.sqrt(2 * WAGON_DEC * room) : 0;
        const target = Math.min(WAGON_V, vCap);
        if (w.v < target) w.v = Math.min(target, w.v + WAGON_ACC * dt);
        else w.v = Math.max(target, w.v - WAGON_DEC * 2 * dt);
        let ds = w.v * dt;
        if (ds > room) ds = Math.max(0, room);
        w.s -= ds;
        w.dist -= ds;
        if (w.s < -10) w.gone = true;
      } else if (w.state === 'incoming') {
        // forwards out of the depot tunnel, stopping exactly against the engine / the wagon in front
        let limit = w.target;
        for (const o of W.wagons) if (o !== w && o.lane === w.lane && o.s > w.s) limit = Math.min(limit, o.s - o.L - C.GAP * TS);
        const dist = limit - w.s;
        const vCap = dist > 0 ? Math.sqrt(2 * WAGON_DEC * dist) : 0;
        const target = Math.min(WAGON_V, vCap);
        if (w.v < target) w.v = Math.min(target, w.v + WAGON_ACC * dt);
        else w.v = Math.max(target, w.v - WAGON_DEC * 2 * dt);
        let ds = w.v * dt;
        if (ds > dist) ds = Math.max(0, dist);
        w.s += ds;
        w.dist += ds;
        if (w.target - w.s < 0.5 && w.v < 10) {
          w.s = w.target;
          w.v = 0;
          w.state = 'coupled';
          w.hop = 0.35;
          spark(w.lane, w.dir, w.s + (C.GAP / 2) * TS);
        }
      }
    }
    if (W.wagons.some((w) => w.gone)) W.wagons = W.wagons.filter((w) => !w.gone);
  };

  /* ---------- triggers ---------- */
  W.afterArrive = function (t) {
    if (t.cars.length === 0) {
      if ((t.wantsWagons || W.couplePending || Math.random() < AUTO_COUPLE) && W.canCouple(t)) startCouple(t);
    } else if ((t.wantsUncouple || W.uncouplePending || Math.random() < AUTO_UNCOUPLE) && W.canUncouple(t)) {
      startUncouple(t);
    }
  };

  function oldest(test) {
    let best = null;
    for (const t of W.trains) if (test(t) && (!best || t.dwellAge > best.dwellAge)) best = t;
    return best;
  }

  /* Desk button: take the wagons off a train standing in a station. If none can do it right now
     (usually because another train is queued behind it), pick the last train on a track that is
     still heading for a station and keep the track behind it clear, so it uncouples on arrival.
     No such train either? A new one comes out of the tunnel to do it. */
  function tryUncouple() {
    const t = oldest(W.canUncouple);
    if (t) {
      startUncouple(t);
      return true;
    }
    if (W.trains.some((o) => o.wantsUncouple)) return true; // one is already on its way
    let best = null;
    for (const o of W.trains) {
      if (o.state !== 'run' || !o.cars.length || o.wantsWagons || o.stopIdx >= W.laneStops[o.lane].length) continue;
      if (!clearBehind(o)) continue;
      const toGo = W.laneStops[o.lane][o.stopIdx].s - o.s;
      if (!best || toGo < best.toGo) best = { o, toGo };
    }
    if (best) {
      best.o.wantsUncouple = true;
      W.laneFlash[best.o.lane] = 1;
      return true;
    }
    // nobody suitable: send in a fresh train that will uncouple at the station
    const lanes = [0, 1, 2, 3].filter((l) => W.canSpawn(l));
    if (!lanes.length || maxCars() === 0) return false;
    const nt = W.spawn(pick(lanes));
    nt.wantsUncouple = nt.cars.length > 0;
    TT.audio.dingDong();
    return true;
  }

  W.uncouple = function () {
    TT.audio.clank();
    if (!tryUncouple()) W.uncouplePending = true;
  };

  /* Every frame: a pending "uncouple" keeps looking for a train it can use. */
  W.shuntTick = function () {
    if (W.uncouplePending && tryUncouple()) W.uncouplePending = false;
  };

  /* Is an uncouple / couple show waiting to happen? (lights the button's lamp) */
  W.shuntQueued = (mode) =>
    mode === 'uncouple'
      ? W.uncouplePending || W.trains.some((t) => t.wantsUncouple)
      : W.couplePending || W.trains.some((t) => t.wantsWagons);

  /* Desk button: give a lone engine its wagons. No lone engine around? One comes out of the tunnel. */
  W.couple = function () {
    TT.audio.clank();
    const t = oldest(W.canCouple);
    if (t) {
      startCouple(t);
      return;
    }
    const lanes = [0, 1, 2, 3].filter((l) => W.canSpawn(l));
    if (lanes.length) {
      W.spawn(pick(lanes), true);
      TT.audio.dingDong();
    } else {
      W.couplePending = true;
    }
  };
})();
