// The office at night as a control room, seen from the front: a wall of dark panels under a lit ceiling strip, two wall
// displays where each space is a glowing data bar, a round clock, a server rack with glass doors beside a terminal on a lit
// console, a coolant core, a throughput tower that fills as work ships, and a glossy floor with a perspective grid.
// Solid pieces in dark metal and glass, shaded with native gradients, lit in cyan; lights pulse with native .loop().
import { div } from "gpui-kit";
import { PathBuilder, Background } from "gpui-kit";

const U = 4;
const snap = (v) => Math.round(v / U) * U;
const r = (x, y, w, h, c) => div().absolute().left(x).top(y).w(w).h(h).bg(c);
const rnd = (i) => { const v = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };

// The control room's colours: cyan light on black, green for shipped, red for needs you, amber for a warning.
export const TECH = {
  wall: "#03070b", floor: "#010305", panel: "#01050a", cyan: "#22d3ee", ice: "#a5f3fc", blue: "#3b82f6",
  green: "#34d399", red: "#ff4d6d", amber: "#fbbf24", slate: "#334155", text: "#cffafe",
};
const C = TECH;
// Metal from light to dark: lit edges, faces, shadows.
const M = { hi: "#4b5d75", lit: "#3b4d63", face: "#243244", mid: "#1b2533", dark: "#0d141d", deep: "#070c12" };
const pulse = (el, from, period, easing = "ease-in-out") => el.loop("opacity", { from, to: 1, period, easing });

// Gradients, fills and paths are native objects that can be reused: each is made once (making one is a host call).
const FILLS = new Map(), PATHS = new Map();
const lin = (angle, a, b) => {
  const k = `${angle}|${a}|${b}`;
  if (!FILLS.has(k)) FILLS.set(k, Background.linear_gradient(angle, a, b));
  return FILLS.get(k);
};
const rectPath = () => {
  if (!PATHS.has("rect")) PATHS.set("rect", PathBuilder.fill().move_to("0%", "0%").line_to("100%", "0%").line_to("100%", "100%").line_to("0%", "100%").close().build());
  return PATHS.get("rect");
};
// A rectangle with its corners cut by `cut` of its shorter side.
const cutPath = (cut, aspect) => {
  if (!cut) return rectPath();
  const key = `${cut}|${aspect.toFixed(2)}`;
  if (!PATHS.has(key)) {
    const cx = +(cut * Math.min(1, 1 / aspect) * 100).toFixed(2), cy = +(cut * Math.min(1, aspect) * 100).toFixed(2);
    PATHS.set(key, PathBuilder.fill().add_polygon([[`${cx}%`, "0%"], [`${100 - cx}%`, "0%"], ["100%", `${cy}%`], ["100%", `${100 - cy}%`], [`${100 - cx}%`, "100%"], [`${cx}%`, "100%"], ["0%", `${100 - cy}%`], ["0%", `${cy}%`]], true).build());
  }
  return PATHS.get(key);
};
// A glass reflection: a slanted band.
const glossPath = () => {
  if (!PATHS.has("gloss")) PATHS.set("gloss", PathBuilder.fill().add_polygon([["24%", "0%"], ["46%", "0%"], ["26%", "100%"], ["4%", "100%"]], true).build());
  return PATHS.get("gloss");
};
const paint = (x, y, w, h, path, bg) => div().absolute().left(x).top(y).w(w).h(h).child(window.paint_path(path, bg).absolute().left(0).top(0).size_full());
// A solid piece shaded from `a` to `b` toward `angle` (0 up, 90 right, 180 down), corners cut by `cut`.
export const slab = (x, y, w, h, angle, a, b, cut = 0) => (w > 0 && h > 0 ? paint(x, y, w, h, cutPath(cut, w / h), lin(angle, a, b)) : div().absolute());
const shine = (x, y, w, h, a = "#ffffff12") => (w > 0 && h > 0 ? paint(x, y, w, h, glossPath(), lin(90, a, a)) : div().absolute());
// A layer filling its parent with a gradient from `c` to transparent; exported for main.js, where `window` is Herdr's, not the global.
export const fade = (c, angle = 0) => window.paint_path(rectPath(), lin(angle, c, c.slice(0, 7) + "00")).absolute().left(0).top(0).size_full();
const glow = (x, y, w, h, c, angle = 0) => (w > 0 && h > 0 ? div().absolute().left(x).top(y).w(w).h(h).child(fade(c, angle)) : div().absolute());
// A light with a soft halo around it.
const lamp = (x, y, w, h, c) => [r(x - 2, y - 2, w + 4, h + 4, c + "33"), r(x, y, w, h, c)];
// Many thin lines as one native path, made once per size: segments are [x0, y0, x1, y1] inside a box at (x, y).
function lines(key, x, y, w, h, make, color, width = 1) {
  if (w <= 0 || h <= 0) return [];
  if (!PATHS.has(key)) {
    let p = PathBuilder.stroke(width);
    for (const [x0, y0, x1, y1] of make()) p = p.move_to(x0, y0).line_to(x1, y1);
    PATHS.set(key, p.build());
  }
  return [div().absolute().left(x).top(y).w(w).h(h).child(window.paint_path(PATHS.get(key), color).absolute().left(0).top(0).size_full())];
}

// The server rack in the corner: a cabinet in dark metal with a glass door, a unit per row with a status light (a fast green
// one per sub-agent or shell job in the office), an audio meter on top while music plays; and beside it a terminal on a slim
// lit console, streaming code, a log and a progress bar.
const LEDS = [C.cyan, C.blue, C.green, C.cyan, C.slate, C.ice];
function ledWall(x, w, base, isMusicPlaying = false, load = 0) {
  const o = [], top = 8, rw = w >= 64 ? snap(Math.min(28, w * 0.34)) : snap(w), rh = snap(Math.min(base - top, 80)), rt = base - rh;
  // the cabinet: shaded sides, a lit left edge and top cap, a dark interior
  o.push(r(x - 4, rt - 2, rw + 8, rh + 2, C.cyan + "0a"), slab(x - 1, rt, rw + 2, rh, 90, M.face, M.dark, 0.03),
    r(x - 1, rt, 1, rh, M.hi), slab(x - 1, rt, rw + 2, 4, 180, M.hi, M.mid), r(x + 2, rt + 5, rw - 4, rh - 8, "#03070c"));
  const units = Math.max(3, Math.floor((rh - 12) / 9));
  for (let k = 0; k < units; k++) {
    const uy = rt + 7 + k * 9, ux = x + 3, uw = rw - 6;
    o.push(slab(ux, uy, uw, 7, 180, M.face, M.dark), r(ux, uy, uw, 1, M.lit));
    for (let v = 0; v < Math.floor((uw - 12) / 3); v++) o.push(r(ux + 9 + v * 3, uy + 2, 1, 3, "#00000099"));
    const busy = k < load, c = busy ? C.green : LEDS[k % LEDS.length];
    const led = div().absolute().left(0).top(0).w(1).h(1).children(lamp(ux + 2, uy + 2, 4, 3, c));
    o.push(busy ? led.loop("opacity", { from: 0.15, to: 1, period: 220 + ((k * 97) % 240), easing: "linear" })
      : k % 3 === 1 ? pulse(led, 0.25, 700 + k * 230) : led.opacity(0.75));
  }
  // the glass door: a reflection and a lit edge
  o.push(shine(x + 1, rt + 4, rw - 2, rh - 6, "#ffffff0f"), r(x + rw - 2, rt + 5, 1, rh - 8, C.cyan + "66"));
  if (w >= 64) {
    // the audio meter: five bars, still and dim until music plays
    const mx = x + 3, my = rt - 12;
    o.push(slab(mx - 2, my, 24, 12, 180, M.mid, M.deep, 0.15));
    for (let b = 0; b < 5; b++) {
      const bar = r(mx + b * 4, my + 2, 3, 8, isMusicPlaying ? (b % 2 ? C.cyan : C.ice) : C.slate);
      o.push(isMusicPlaying ? bar.loop("opacity", { from: 0.15, to: 1, period: 380 + b * 130, easing: "ease-in-out" }) : bar.opacity(0.5));
    }
  }
  if (w < 64) return o;
  const flick = (el, from, period) => el.loop("opacity", { from, to: 1, period, easing: "linear" });
  const mx = x + rw + 6, mw = snap(w - rw - 6), deskY = base - 17;
  const mh = Math.max(24, Math.min(deskY - top - 20, Math.round(mw * 0.8)));
  const my = deskY - 11 - mh;
  // the console: a shaded top with a lit front edge and its glow, a front panel, two legs
  o.push(glow(mx - 8, my - 8, mw + 16, mh + 16, C.cyan + "12", 0),
    slab(mx - 6, deskY - 2, mw + 12, 4, 180, M.hi, M.face, 0.2), r(mx - 6, deskY + 2, mw + 12, 1, C.cyan), glow(mx - 6, deskY + 3, mw + 12, 7, C.cyan + "40", 180),
    slab(mx - 4, deskY + 3, mw + 8, 6, 180, M.mid, M.deep), slab(mx - 3, deskY + 9, 3, base - deskY - 9, 90, M.lit, M.dark), slab(mx + mw, deskY + 9, 3, base - deskY - 9, 90, M.lit, M.dark),
    // the monitor on a slim arm: a shaded bezel, a glass screen
    slab(mx + Math.floor(mw / 2) - 1, my + mh, 3, deskY - my - mh - 2, 90, M.hi, M.dark), slab(mx + Math.floor(mw / 2) - 7, deskY - 4, 15, 2, 180, M.hi, M.mid),
    slab(mx - 3, my - 3, mw + 6, mh + 6, 180, M.lit, M.dark, 0.04), r(mx - 3, my - 3, mw + 6, 1, M.hi),
    slab(mx, my, mw, mh, 180, "#0a1f30", "#02070c"),
    r(mx, my, mw, 4, C.cyan + "26"), flick(r(mx + mw - 10, my + 1, 7, 2, C.green), 0.35, 1000),
    slab(mx + 3, deskY - 5, Math.min(mw - 14, 26), 3, 180, M.lit, M.mid), r(mx + 3, deskY - 2, Math.min(mw - 14, 26), 1, C.cyan + "88"));
  const edH = Math.floor((mh - 12) * 0.45), tY = my + 6 + edH + 2, tH = my + mh - 3 - tY;
  const rows = Math.floor(edH / 4), indents = [0, 1, 1, 2, 2, 1, 2, 0, 1, 2, 1, 0], right = mx + mw - 6;
  const CODE = [C.cyan, C.blue, C.ice, C.green, C.slate];
  for (let row = 0; row < rows; row++) {
    const ry = my + 7 + row * 4;
    if (row % 5 === 4) continue;
    let cx = mx + 4 + indents[row % indents.length] * 4;
    for (let part = 0; part < 3; part++) {
      const pw = 4 + Math.floor(rnd(row * 7 + part * 3) * 11);
      if (cx + pw > right) break;
      o.push(r(cx, ry, pw, 1, CODE[Math.floor(rnd(row * 11 + part * 5 + 2) * CODE.length)] + "cc"));
      cx += pw + 2;
    }
  }
  if (rows > 1) o.push(flick(r(mx + 2, my + 6 + 4, mw - 4, 3, C.cyan + "22"), 0.15, 1100));
  if (tH >= 10) {
    o.push(r(mx, tY, mw, 1, C.cyan + "33"));
    const logRows = Math.min(4, Math.floor((tH - 6) / 4));
    for (let l = 0; l < logRows; l++) {
      const y = tY + 3 + l * 4, cur = l === logRows - 1, wid = 5 + Math.floor(rnd(l * 5 + 2) * Math.max(1, mw - 24));
      o.push(cur ? flick(r(mx + 2, y, 2, 2, C.amber), 0.1, 520) : r(mx + 2, y, 2, 2, C.green), flick(r(mx + 6, y, Math.min(wid, mw - 10), 1, cur ? C.text : C.cyan + "88"), cur ? 0.25 : 0.55, cur ? 330 : 1100 + l * 370));
    }
    const py = tY + tH - 3, segs = Math.floor((mw - 6) / 3), lit = Math.max(1, segs - 3);
    for (let q = 0; q < segs; q++) { const seg = r(mx + 3 + q * 3, py, 2, 1, q < lit ? C.cyan : C.slate); o.push(q === lit - 1 ? flick(seg, 0.2, 600) : seg); }
  }
  o.push(shine(mx, my, mw, mh, "#ffffff0d"));
  return o;
}

// Where the wall ends and the floor begins: 30% of the panel, but never taller than WALL_MAX so the floor keeps its room.
const WALL_MAX = 120;
export const yHorizon = (H) => snap(Math.min(snap(H) * 0.3, WALL_MAX));

// The time of day from the local clock: the display's time marker and its colour follow it.
const PHASES = {
  night: { mark: C.cyan },
  dawn: { mark: C.amber },
  day: { mark: C.ice },
  dusk: { mark: C.amber },
};
export function phaseOf(date) {
  const h = date.getHours() + date.getMinutes() / 60;
  const name = h >= 5 && h < 7.5 ? "dawn" : h >= 7.5 && h < 17.5 ? "day" : h >= 17.5 && h < 20.5 ? "dusk" : "night";
  // How far the sun (5:00 to 20:30) or the moon (20:30 to 5:00) has crossed the sky, 0 to 1.
  const progress = name === "night" ? (((h - 20.5) + 24) % 24) / 8.5 : (h - 5) / 15.5;
  return { name, h, progress: Math.max(0, Math.min(1, progress)) };
}

// Where everything on the wall is, shared by the drawing and by the clickable spots over it (main.js).
export function sceneLayout(W, H) {
  W = snap(W); H = snap(H);
  const yH = yHorizon(H), base = yH - 8;
  const rackW = Math.max(64, Math.min(110, snap(W * 0.27))), rackX = W - rackW - 10;
  const rackCab = rackW >= 64 ? snap(Math.min(28, rackW * 0.34)) : snap(rackW), rackTop = base - snap(Math.min(base - 8, 80));
  const cw = rackX - 30, x0 = 38, usable = cw - 10 - x0;
  // The clock has a slot of its own, wide enough for its bezel and a margin clear of the displays' bezels: between the two
  // displays, or right of a single one in a narrow office (it used to sit on top of that one). An office too narrow for a
  // display and a slot of at least 26 has no clock.
  const CLOCK_SLOT = 44;
  const two = usable >= 80 + CLOCK_SLOT;
  const gap = two ? Math.max(CLOCK_SLOT, snap(usable * 0.26)) : 0;
  const side = Math.min(CLOCK_SLOT, usable - 28);
  const wA = two ? snap((usable - gap) / 2) : side >= 26 ? snap(usable - side) : Math.max(8, usable), wB = usable - wA - gap;
  const slot = two ? gap : Math.max(0, usable - wA);
  // A short wall gets shorter windows, so the board still fits under them.
  const winY = snap(yH * 0.1), winH = snap(yH * (yH < 160 ? 0.5 : 0.58));
  const wins = [{ x: x0, w: snap(wA), seed: 1, moon: true }, ...(two ? [{ x: x0 + wA + gap, w: snap(wB), seed: 4, moon: false }] : [])].map((o) => ({ ...o, y: winY, h: winH }));
  const buildings = wins.flatMap((wn) => {
    const bw = snap(wn.w / 6);
    return Array.from({ length: 6 }, (_, i) => {
      const bh = snap(14 + rnd(i + wn.seed * 7) * wn.h * 0.5);
      return { x: wn.x + i * bw, y: wn.y + wn.h - bh, w: bw - 2, h: bh, i, seed: wn.seed };
    });
  });
  // The clock's face: its bezel (3 more) and a 1px margin stay clear of the displays' 4px bezels.
  const fit = Math.min(14, Math.floor(slot / 2) - 8);
  const cx = x0 + wA + Math.floor(slot / 2), rr = fit >= 5 ? fit : 0;
  const sign = two && gap >= 44 && base - 48 >= 88 ? { x: cx - 16, y: 48, w: 32, h: 32 } : null;
  // The board: a dot-matrix strip on the wall under the windows, between the plant and the water cooler, when there is room.
  const sill = winY + winH + 4, bx = x0 - 2, bw = cw - 8 - bx, bh = 16;
  const board = base - sill >= 30 && bw >= 96 ? { x: bx, y: snap(sill + Math.max(6, (base - sill - bh) / 2 - 4)), w: bw, h: bh } : null;
  return { W, H, yH, base, rackX, rackW, rackCab, rackTop, cw, wins, buildings, two, cx, cy: 26, rr, sign, board,
    cooler: { x: cw, y: base - 54, w: 20, h: 54 }, plant: { x: 0, y: base - 84, w: 36, h: 84 } };
}

// opts: { music, now (Date), spaces: [{ id, name, status, active }], needYou, load, shipped, droop }.
// A boolean is the old signature (music playing).
export function scene(W, H, opts = {}) {
  if (typeof opts === "boolean") opts = { music: opts };
  const Lo = sceneLayout(W, H);
  ({ W, H } = Lo);
  const { yH, base, wins, buildings, cx, cy, rr } = Lo;
  const now = opts.now ?? new Date();
  const ph = phaseOf(now), P = PHASES[ph.name];
  const L = [];

  // The wall: dark panels shaded from the lit ceiling strip down, their seams, a shaded baseboard with a lit edge.
  L.push(slab(0, 0, W, base, 180, "#0c1824", "#04080d"),
    ...lines(`seams|${W}|${base}`, 0, 0, W, base, () => {
      const s = [];
      for (let x = 44; x < W; x += 44) s.push([x, 4, x, base]);
      s.push([0, Math.round(base * 0.62), W, Math.round(base * 0.62)]);
      return s;
    }, "#00000099"),
    ...lines(`seamlit|${W}|${base}`, 0, 0, W, base, () => {
      const s = [];
      for (let x = 45; x < W; x += 44) s.push([x, 4, x, base]);
      s.push([0, Math.round(base * 0.62) + 1, W, Math.round(base * 0.62) + 1]);
      return s;
    }, "#ffffff0a"),
    r(0, 0, W, 2, C.cyan + "cc"), glow(0, 2, W, 26, C.cyan + "1f", 180),
    slab(0, base - 7, W, 7, 180, M.lit, M.dark), r(0, base, W, 1, C.cyan), glow(0, base - 18, W, 11, C.cyan + "14", 0),
    r(0, base + 1, W, yH - base - 1, "#000000"));

  // The displays where the windows were: a shaded bezel around a glass screen with a reflection. Each space is a glowing bar
  // (one per space, in the spaces list's order): cyan at work, red with a blinking beacon when it needs you, green when it has
  // shipped, dim slate when quiet; the floor you are on has a bright cap. A marker on the top edge shows how far the day
  // (or night) has gone.
  for (const wn of wins) {
    L.push(r(wn.x - 10, wn.y - 10, wn.w + 20, wn.h + 20, C.cyan + "0a"), r(wn.x - 6, wn.y - 6, wn.w + 12, wn.h + 12, C.cyan + "0d"),
      slab(wn.x - 4, wn.y - 4, wn.w + 8, wn.h + 8, 180, M.lit, M.dark, 0.04), r(wn.x - 4, wn.y - 4, wn.w + 8, 1, M.hi),
      r(wn.x - 1, wn.y - 1, wn.w + 2, wn.h + 2, "#000000"), slab(wn.x, wn.y, wn.w, wn.h, 180, "#08202f", "#02070c"),
      ...lines(`grid|${wn.w}|${wn.h}`, wn.x, wn.y, wn.w, wn.h, () => {
        const s = [];
        for (let y = 8; y < wn.h; y += 8) s.push([0, y, wn.w, y]);
        return s;
      }, C.cyan + "12"),
      pulse(r(wn.x + wn.w - 7, wn.y + wn.h + 1, 4, 2, C.cyan), 0.3, 2200));
  }
  {
    const span = wins.reduce((n, wn) => n + wn.w - 8, 0);
    let along = ph.progress * span;
    const wn = wins.find((w) => { if (along <= w.w - 8) return true; along -= w.w - 8; return false; }) ?? wins[wins.length - 1];
    const mx = Math.round(wn.x + 4 + Math.min(along, wn.w - 8));
    L.push(r(wn.x + 4, wn.y + 3, Math.max(0, mx - wn.x - 4), 1, P.mark + "66"), pulse(div().absolute().left(0).top(0).w(1).h(1).children(lamp(mx - 1, wn.y + 2, 3, 3, P.mark)), 0.4, 1800));
  }
  const spaceList = opts.spaces ?? [];
  for (const b of buildings) {
    const k = buildings.indexOf(b), sp = spaceList[k] ?? null, st = sp?.status ?? null;
    const c = st === "blocked" ? C.red : st === "done" ? C.green : st === "working" ? C.cyan : sp ? C.blue : C.slate;
    const strong = Boolean(st);
    const bar = slab(b.x, b.y, b.w, b.h, 0, c + (strong ? "cc" : "55"), c + (strong ? "33" : "14"));
    L.push(r(b.x - 1, b.y - 1, b.w + 2, b.h + 1, c + (strong ? "22" : "0a")), st === "working" ? pulse(bar, 0.55, 900 + ((b.i * 137) % 700)) : bar,
      r(b.x, b.y, b.w, 2, sp?.active ? C.ice : c + (strong ? "" : "88")));
    if (st === "blocked") L.push(div().absolute().left(0).top(0).w(1).h(1).children(lamp(b.x + Math.floor(b.w / 2) - 2, b.y - 6, 4, 3, C.red)).loop("opacity", { from: 0.15, to: 1, period: 480, easing: "linear" }));
  }
  for (const wn of wins) L.push(shine(wn.x, wn.y, wn.w, wn.h, "#ffffff0f"));

  // The clock between the displays: a metal bezel around a dark face with a glowing ring, four ticks and two hands.
  if (rr > 0) {
    const mins = now.getMinutes(), hrs = (now.getHours() % 12) + mins / 60, d = rr * 2;
    const hand = (len, ang) => [rr, rr, rr + Math.sin(ang) * len, rr - Math.cos(ang) * len];
    const disc = (pad, el) => el.absolute().left(cx - rr - pad).top(cy - rr - pad).w(d + pad * 2).h(d + pad * 2).rounded_full();
    L.push(disc(4, div().bg(C.cyan + "12")), disc(3, div().bg(M.face).border_1().border_color(M.hi)), disc(0, div().bg("#03080d").border_1().border_color(C.cyan + "cc")),
      disc(-3, div().border_1().border_color(C.cyan + "33")),
      r(cx - 1, cy - rr + 2, 2, 3, C.cyan), r(cx - 1, cy + rr - 5, 2, 3, C.cyan + "88"), r(cx - rr + 2, cy - 1, 3, 2, C.cyan + "88"), r(cx + rr - 5, cy - 1, 3, 2, C.cyan + "88"));
    for (const [len, ang, col, wd] of [[rr - 4, (mins / 60) * 2 * Math.PI, C.cyan, 1.5], [Math.max(3, rr - 8), (hrs / 12) * 2 * Math.PI, C.text, 2]]) {
      let p = PathBuilder.stroke(wd);
      const [x0, y0, x1, y1] = hand(len, ang);
      p = p.move_to(x0, y0).line_to(x1, y1);
      L.push(div().absolute().left(cx - rr).top(cy - rr).w(d).h(d).child(window.paint_path(p.build(), col).absolute().left(0).top(0).size_full()));
    }
    L.push(...lamp(cx - 1, cy - 1, 3, 3, C.red));
  }

  // The sign under the clock: how many agents need you (red, pulsing). Nothing when nobody does; the board has the rest.
  if (Lo.sign && (opts.needYou ?? 0) > 0) {
    const { x, y, w, h } = Lo.sign, n = opts.needYou;
    L.push(pulse(r(x - 4, y - 4, w + 8, h + 8, C.red + "33"), 0.35, 900), slab(x - 2, y - 2, w + 4, h + 4, 180, M.lit, M.dark, 0.08), slab(x, y, w, h, 180, "#3a0a14", "#14030a"),
      r(x, y, w, 1, C.red),
      div().absolute().left(x).top(y).w(w).h(h - 6).flex().items_center().justify_center().font_family("JetBrains Mono").font_bold().text_size(n > 9 ? 13 : 16).text_color(C.red).child(n > 99 ? "99+" : String(n)),
      div().absolute().left(x).top(y + h - 11).w(w).h(9).flex().items_center().justify_center().font_family("JetBrains Mono").font_bold().text_size(6.5).text_color("#fecdd3").child("NEED YOU"),
      shine(x, y, w, h, "#ffffff10"));
  }

  // No room for the sign (a narrow office): the count rides on the clock as a small red badge instead.
  // It stays inside the clock's bezel, so it never touches a display; no clock (too narrow), no badge: the board says it.
  if (!Lo.sign && rr > 0 && (opts.needYou ?? 0) > 0) {
    const n = opts.needYou, bx = cx + rr - 9, by = cy + rr - 8;
    L.push(pulse(r(bx, by, 12, 10, C.red), 0.4, 900),
      div().absolute().left(bx).top(by).w(12).h(10).flex().items_center().justify_center().font_family("JetBrains Mono").font_bold().text_size(7.5).text_color("#1a0508").child(n > 9 ? "9+" : String(n)));
  }

  // The coolant core stands on the baseboard, left of the rack: a glass tube between two metal caps, filled two-thirds with
  // glowing coolant, a bubble rising now and then.
  const cw = Lo.cw;
  L.push(r(cw - 4, base - 60, 28, 60, C.cyan + "0c"),
    slab(cw - 2, base - 12, 24, 12, 180, M.lit, M.dark, 0.15), r(cw - 2, base - 12, 24, 1, M.hi), pulse(div().absolute().left(0).top(0).w(1).h(1).children(lamp(cw + 8, base - 7, 4, 2, C.cyan)), 0.3, 1600),
    slab(cw + 3, base - 49, 14, 37, 90, "#ffffff1a", "#ffffff06"),
    slab(cw + 4, base - 36, 12, 24, 180, C.cyan + "dd", C.blue + "cc"), r(cw + 4, base - 36, 12, 1, C.ice),
    // Loop values are kept small and relative to a normally placed lane: Herdr doesn't scale loop values by the zoom.
    div().absolute().left(cw + 9).top(base - 36).w(2).h(22).child(r(0, 20, 2, 2, C.ice).loop("top", { from: 20, to: 0, period: 2600, easing: "ease-in" })),
    r(cw + 5, base - 47, 2, 33, "#ffffff44"),
    slab(cw + 1, base - 56, 18, 7, 180, M.hi, M.mid, 0.2), r(cw + 6, base - 58, 8, 2, M.lit));

  // The throughput tower in the left corner: a metal cabinet whose light segments fill with the work shipped today (one more
  // at 1, 4, 8, 13, 19 and 26 tasks, all green from 30). While someone has waited on you for a long time it runs amber and blinks.
  const shipped = Math.max(0, opts.shipped ?? 0), droop = Boolean(opts.droop);
  const STEPS = [1, 4, 8, 13, 19, 26], lit = 1 + STEPS.filter((n) => shipped >= n).length, done = shipped >= 30;
  const tx = 8, tw = 20, sh = 8, segs = 7, tb = base - 4, ttop = tb - segs * (sh + 2) - 4;
  L.push(r(tx - 8, ttop - 4, tw + 16, tb - ttop + 6, C.cyan + "0a"), slab(tx - 4, ttop, tw + 8, tb - ttop + 4, 90, M.face, M.dark, 0.06), r(tx - 4, ttop + 2, 1, tb - ttop, M.hi),
    slab(tx - 4, ttop, tw + 8, 3, 180, M.hi, M.mid), r(tx - 2, ttop + 4, tw + 4, tb - ttop - 2, "#03070c"));
  for (let s = 0; s < segs; s++) {
    const on = s < lit, c = droop ? C.amber : done ? C.green : s === lit - 1 ? C.ice : C.cyan, y = tb - (s + 1) * (sh + 2);
    if (!on) { L.push(r(tx, y, tw, sh, "#0f1a24")); continue; }
    const seg = div().absolute().left(0).top(0).w(1).h(1).child(r(tx - 1, y - 1, tw + 2, sh + 2, c + "26")).child(slab(tx, y, tw, sh, 90, c, c + "99")).child(r(tx, y, tw, 1, "#ffffff55"));
    L.push(droop || s === lit - 1 ? pulse(seg, droop ? 0.2 : 0.5, droop ? 900 : 1800) : seg);
  }
  L.push(shine(tx - 2, ttop + 4, tw + 4, tb - ttop - 2, "#ffffff0d"));

  // The tech corner, with the office's load on the rack.
  L.push(...ledWall(Lo.rackX, Lo.rackW, base, Boolean(opts.music), Math.max(0, opts.load ?? 0)));

  // The floor: glossy black shaded from the horizon down, a perspective grid running to a point above the middle of the wall,
  // a glow along the horizon, and the light of the rack, the console and the tower reflected under them.
  const fh = H - yH, vx = W / 2, vy = -fh * 0.9;
  L.push(slab(0, yH, W, fh, 180, "#081521", "#010204"),
    ...lines(`floor|${W}|${fh}`, 0, yH, W, fh, () => {
      const s = [];
      for (let k = -12; k <= 12; k++) {
        const xb = vx + k * Math.max(40, W / 8), t = (0 - vy) / (fh - vy);
        s.push([vx + (xb - vx) * t, 0, xb, fh]);
      }
      for (let k = 1; k <= 10; k++) { const y = fh * (k / 10) ** 1.7; s.push([0, y, W, y]); }
      return s;
    }, C.cyan + "1f"),
    glow(0, yH, W, 22, C.cyan + "26", 180),
    glow(Lo.rackX - 4, yH, Lo.rackW + 8, 26, C.cyan + "22", 180), glow(tx - 6, yH, tw + 12, 22, C.cyan + "1c", 180), glow(cw - 2, yH, 24, 18, C.cyan + "18", 180));

  return div().absolute().left(0).top(0).w(W).h(H).overflow_hidden().children(L);
}

// Where each desk stands: x as a fraction of the width, y of the floor. Two staggered columns.
export const SLOTS = [
  [0.27, 0.0], [0.74, 0.1], [0.27, 0.62], [0.74, 0.72], [0.27, 1.0], [0.74, 1.0],
];
