# 🚂 Choo-Choo Control Center

A train control room for a 2½-year-old. Every tap does something happy: a train rolls out of the tunnel, a train leaves the station, or the trains go "toot-toot".

Plain HTML5 Canvas + JavaScript, no build step and no downloads. Sounds are made in the browser.

## Start

- **Easiest (macOS):** double-click `start.command`. It starts a tiny local server and opens Chrome.
- **Or:** open `index.html` in a browser. Everything works except possibly the multi-monitor popups.
- **Or:** run `python3 -m http.server 8765` in this folder and open http://127.0.0.1:8765

Press the big green ▶. The game goes full screen, plays a jingle, and keeps the screen awake.

![The grown-up menu: a big green play button, "Use all my screens" and a sound switch, over the blurred railway](docs/screenshots/menu.png)

*The grown-up menu. The game waits behind it until ▶ is pressed.*

## Several monitors

- **Chrome / Edge:** press **🖥️ Use all my screens** in the menu and allow *Window management*. A window opens on each extra monitor. Tap each one once to make it full screen, then press ▶ on the main screen. If the browser blocks a window, an **Open screen N** button appears; press it to open that one.
- **Any browser:** drag or resize the window so it stretches across your monitors. The railway grows to fill it, with a station and a button panel for every screen width.

All screens show one continuous railway, in left-to-right desk order. Trains drive from one screen to the next. Tunnels sit only at the far left and far right ends.

## What the little one sees

![Four tracks with trains: the red train is in the station with people getting on, the blue train counts down to leave, the green and purple trains are arriving, and music notes fly up from the yellow button](docs/screenshots/station.png)

*A busy moment. Red is in the station and people are getting on. Blue counts down to leave ("1"). Green and purple are arriving. The ♪ music button was just pressed, so notes are flying.*

| Area | What happens |
|---|---|
| **Status board** (top) | Every track has a card: its symbol, a status light (➡ arriving · ⏸ in station · 2-1 countdown leaving · ✓ on its way · z sleeping), a train count and a progress bar. Next to it are a clock and a sun (tap it: it giggles and spins). |
| **Tracks** (middle) | 4 coloured tracks (♥ red, ★ blue, ● green, ◆ purple). Each has station platforms with passengers who board and get off, and signals at both ends of every platform. A lit control-room line under each train shows where it is. A green dashed route lights up ahead of a train that is leaving. |
| **Control desk** (bottom) | Big glossy buttons, one per track (with status lights), plus the big yellow ♪ toot button. Beside them sit the **pink uncouple** button and the **teal couple** button (two little wagons). On wide screens there are also a speed gauge (tap it: boing) and a day/night lever (stars, moon, headlights). On 4:3 screens only the two shunting buttons fit. |

**One tap on a track (button, card, rails or the train):**
1. A train has been resting in the station → *ding-ding*, the signal blinks yellow, and after a 2-second countdown it leaves (green signal, whistle).
2. Otherwise, if there is room → *ding-dong*, a new train comes out of the tunnel.
3. Otherwise → that train hops and toots.

Taps on the station building, the sky, or empty desk space also do something. With no taps at all, an autopilot keeps trains coming and going, and now and then it puts on a shunting show by itself.

**Keyboard mashing** works too, and the desk button it stands for lights up:
- Space or Enter = the yellow ♪ music button (toot all). U = uncouple, C = couple.
- Every other key usually sends its own track's train (each key belongs to one track).
- Now and then a random key presses another button instead: about 1 key in 8 plays the ♪ music button, about 1 in 12 starts an uncouple show, and about 1 in 12 starts a couple show. A random key starts a show only when no show of that kind is running or waiting, and only after 5 seconds of ordinary traffic since the last one. That way the trains keep moving between shows.

## Shunting shows

![Uncouple show on the blue track: the engine has pulled away from its wagons and passengers hop out of the doors](docs/screenshots/uncouple.png)

*Uncouple on the blue ★ track. The engine has unhooked and pulled ahead, and everybody hops out of the wagons.*

![Couple show at night on the green track: wagons roll in from the tunnel and hook onto the green engine with a spark, headlights on, moon in the sky](docs/screenshots/couple-night.png)

*Couple at night, after the day/night lever was flipped. Wagons roll in from the tunnel and hook onto the green engine one by one. Watch the spark.*

**Uncouple (pink button):**
1. The engine unhooks from its wagons (clank and sparks) and pulls forward a little.
2. Everybody gets off: passengers hop out of the doors and walk away, waving.
3. The wagons unhook from each other, one coupling at a time.
4. The wagons roll back into the depot tunnel, last one first.
5. The engine rings its bell, counts down, and leaves on its own.

**Couple (teal button):**
1. A lone engine at a station toots and moves up to make room.
2. Wagons roll out of the depot tunnel and hook on one by one, clank, clank.
3. People walk to the doors and hop in.
4. The whole train counts down and leaves together.

If no train can do a show right now, the button still answers:
- **Couple** sends a lone engine out of the tunnel.
- **Uncouple** picks the last train on a track that is heading for a station, or sends a new one. That train uncouples when it gets there.

The button's lamp blinks while a show is running or on its way. Wagons only roll on a track that's clear behind them, and no train may enter that track until the show is over. This was stress-tested on 1, 2 and 3 screens with thousands of random taps: nothing ever collided and every show finished.

## Safe for little hands

- Signals and following distances work like real block signalling: trains wait at red and never overlap. This was stress-tested with thousands of random taps.
- Sounds are rate-limited, so button mashing never turns into noise.
- Pinch-zoom, scrolling, text selection, long-press menus and right-click are all blocked. A tap after an accidental Esc goes back into full screen.
- **Grown-up menu:** press and hold the ⚙️ in the top-right corner for 2 seconds. The menu has sound on/off (remembered), multi-screen and play. Use it to leave full screen too.

## Files

```
index.html        page + grown-up menu
css/style.css     menu styling
js/audio.js       synthesized sounds (Web Audio)
js/draw.js        drawing helpers: trains, faces, people, signals, scenery
js/world.js       layout, train physics, stations, signals, passengers, autopilot
js/shunt.js       uncouple / couple shows and loose wagons
js/actions.js     what every tap / key does, particle effects
js/render.js      drawing one screen's slice of the world
js/hud.js         status board + control desk
js/screens.js     multi-monitor windows (Window Management API)
js/main.js        input, menu, full screen, main loop
docs/screenshots/ the pictures in this README
```
