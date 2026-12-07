// The office at night as a control room, seen from the front: a black wall with a faint grid, two wall displays where each
// space is a data bar, a ring clock, a rack of servers with a terminal beside it, a coolant core, a throughput tower, and a
// floor of glowing perspective grid lines. Thin 1px lines in cyan on black; lights pulse with native .loop().
import { div } from "gpui-kit";
import { PathBuilder, Background } from "gpui-kit";

const U = 4;
const snap = (v) => Math.round(v / U) * U;
const r = (x, y, w, h, c) => div().absolute().left(x).top(y).w(w).h(h).bg(c);
const rnd = (i) => { const v = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };

// The control room's colours: cyan lines on black, green for shipped, red for needs you, amber for a warning.
export const TECH = {
  wall: "#03070b", floor: "#010305", panel: "#01050a", cyan: "#22d3ee", ice: "#a5f3fc", blue: "#3b82f6",
  green: "#34d399", red: "#ff4d6d", amber: "#fbbf24", slate: "#334155", text: "#cffafe",
};
const C = TECH;
// A 1px outline (a frame with no fill), and a thin bracket on each corner of a panel.
const frame = (x, y, w, h, c, fill = null) => { const d = div().absolute().left(x).top(y).w(w).h(h).border_1().border_color(c); return fill ? d.bg(fill) : d; };
const brackets = (x, y, w, h, c, n = 5) => [
  r(x, y, n, 1, c), r(x, y, 1, n, c), r(x + w - n, y, n, 1, c), r(x + w - 1, y, 1, n, c),
  r(x, y + h - 1, n, 1, c), r(x, y + h - n, 1, n, c), r(x + w - n, y + h - 1, n, 1, c), r(x + w - 1, y + h - n, 1, n, c),
];
const pulse = (el, from, period, easing = "ease-in-out") => el.loop("opacity", { from, to: 1, period, easing });
// Many thin lines as one native path (one element, however many lines): segments are [x0, y0, x1, y1] inside a box at (x, y).
function lines(x, y, w, h, segs, color, width = 1) {
  if (!segs.length || w <= 0 || h <= 0) return [];
  let p = PathBuilder.stroke(width);
  for (const [x0, y0, x1, y1] of segs) p = p.move_to(x0, y0).line_to(x1, y1);
  return [div().absolute().left(x).top(y).w(w).h(h).child(window.paint_path(p.build(), color).absolute().left(0).top(0).size_full())];
}
// A soft glow: a gradient from `c` to transparent, toward `angle` (0 = up, 180 = down).
const RECT = () => PathBuilder.fill().move_to("0%", "0%").line_to("100%", "0%").line_to("100%", "100%").line_to("0%", "100%").close().build();
// A layer filling its parent with a gradient from `c` to transparent; exported for main.js, where `window` is Herdr's, not the global.
export const fade = (c, angle = 0) => window.paint_path(RECT(), Background.linear_gradient(angle, c, c.slice(0, 7) + "00")).absolute().left(0).top(0).size_full();
const glow = (x, y, w, h, c, angle = 0) => div().absolute().left(x).top(y).w(w).h(h).child(fade(c, angle));

// The server rack in the corner (one blinking light per unit, a fast green one per sub-agent or shell job in the office), an audio
// meter on top while music plays, and a terminal on a slim console beside it streaming code, a log and a progress bar.
const LEDS = [C.cyan, C.blue, C.green, C.cyan, C.slate, C.ice];
function ledWall(x, w, base, isMusicPlaying = false, load = 0) {
  const o = [], top = 8, rw = w >= 64 ? snap(Math.min(28, w * 0.34)) : snap(w), rh = snap(Math.min(base - top, 80)), rt = base - rh;
  o.push(frame(x, rt, rw, rh, C.cyan + "55", C.panel), r(x, rt, rw, 2, C.cyan + "88"));
  const units = Math.max(3, Math.floor((rh - 12) / 9));
  for (let k = 0; k < units; k++) {
    const uy = rt + 6 + k * 9, ux = x + 3, uw = rw - 6;
    o.push(frame(ux, uy, uw, 7, C.cyan + "22"));
    for (let v = 0; v < Math.floor((uw - 12) / 3); v++) o.push(r(ux + 9 + v * 3, uy + 2, 1, 3, C.cyan + "1f"));
    const busy = k < load, led = r(ux + 2, uy + 2, 4, 3, busy ? C.green : LEDS[k % LEDS.length]);
    o.push(busy ? led.loop("opacity", { from: 0.15, to: 1, period: 220 + ((k * 97) % 240), easing: "linear" })
      : k % 3 === 1 ? pulse(led, 0.25, 700 + k * 230) : led.opacity(0.7));
  }
  if (w >= 64) {
    // the audio meter: five bars, still and dim until music plays
    const mx = x + 3, my = rt - 12;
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
  // the console: a thin lit edge with a glow under it, two legs; the screen floats on a slim arm
  o.push(r(mx - 5, deskY, mw + 10, 1, C.cyan), glow(mx - 5, deskY + 1, mw + 10, 8, C.cyan + "33", 180),
    r(mx - 2, deskY + 1, 1, base - deskY - 1, C.cyan + "44"), r(mx + mw + 1, deskY + 1, 1, base - deskY - 1, C.cyan + "44"),
    r(mx + Math.floor(mw / 2), my + mh, 1, deskY - my - mh, C.cyan + "55"),
    frame(mx - 1, my - 1, mw + 2, mh + 2, C.cyan + "77", C.panel), ...brackets(mx - 3, my - 3, mw + 6, mh + 6, C.cyan, 4),
    r(mx, my, mw, 4, C.cyan + "22"), flick(r(mx + mw - 10, my + 1, 7, 2, C.green), 0.35, 1000),
    r(mx + 3, deskY - 3, Math.min(mw - 14, 26), 2, C.cyan + "55"));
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
  const two = usable >= 100;
  const gap = two ? Math.max(32, snap(usable * 0.26)) : 0;
  const wA = two ? snap((usable - gap) / 2) : usable, wB = usable - wA - gap;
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
  const cx = two ? x0 + wA + Math.floor(gap / 2) : snap(W * 0.5), cr = Math.min(14, Math.floor(gap / 2) - 2) || 14;
  const rr = Math.max(8, cr);
  const sign = gap >= 44 && base - 48 >= 88 ? { x: cx - 16, y: 48, w: 32, h: 32 } : null;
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

  // The wall: black with a faint 16px grid, a lit line under the ceiling and a glowing baseboard.
  const grid = [];
  for (let x = 16; x < W; x += 16) grid.push([x, 0, x, base]);
  for (let y = 16; y < base; y += 16) grid.push([0, y, W, y]);
  L.push(r(0, 0, W, yH, C.wall), ...lines(0, 0, W, base, grid, C.cyan + "0c"), r(0, 0, W, 1, C.cyan + "44"),
    glow(0, base - 14, W, 14, C.cyan + "1c", 0), r(0, base, W, 1, C.cyan + "aa"), r(0, base + 1, W, yH - base - 1, "#000000"));

  // The displays where the windows were: each space is a bar (one per space, in the spaces list's order). A space with an agent at
  // work glows cyan and flickers, one that needs you blinks a red beacon, one that shipped gets a green cap; the floor you are on
  // has a bright top line. Faint scanlines run across; a marker on the top edge shows how far the day (or night) has gone.
  for (const wn of wins) {
    L.push(frame(wn.x - 1, wn.y - 1, wn.w + 2, wn.h + 2, C.cyan + "55", C.panel),
      ...brackets(wn.x - 4, wn.y - 4, wn.w + 8, wn.h + 8, C.cyan + "cc"));
    const scan = [];
    for (let y = 3; y < wn.h; y += 3) scan.push([0, y, wn.w, y]);
    L.push(...lines(wn.x, wn.y, wn.w, wn.h, scan, C.cyan + "08"));
  }
  {
    const span = wins.reduce((n, wn) => n + wn.w - 8, 0);
    let along = ph.progress * span;
    const wn = wins.find((w) => { if (along <= w.w - 8) return true; along -= w.w - 8; return false; }) ?? wins[wins.length - 1];
    const mx = Math.round(wn.x + 4 + Math.min(along, wn.w - 8));
    L.push(r(wn.x + 4, wn.y + 3, Math.max(0, mx - wn.x - 4), 1, P.mark + "55"), pulse(r(mx - 1, wn.y + 2, 3, 3, P.mark), 0.4, 1800));
  }
  const spaceList = opts.spaces ?? [];
  for (const b of buildings) {
    const k = buildings.indexOf(b), sp = spaceList[k] ?? null, st = sp?.status ?? null;
    const c = st === "blocked" ? C.red : st === "done" ? C.green : st === "working" ? C.cyan : null;
    const edge = c ?? (sp ? C.cyan + "55" : C.slate + "88");
    L.push(frame(b.x, b.y, b.w, b.h, edge, st === "working" ? C.cyan + "1f" : c ? c + "14" : null));
    if (sp?.active) L.push(r(b.x, b.y, b.w, 2, C.ice));
    // the bar's level lines: lit and flickering while someone works there
    const rows = Math.max(1, Math.min(6, Math.floor((b.h - 6) / 6)));
    for (let q = 0; q < rows && c; q++) {
      const line = r(b.x + 2, b.y + b.h - 4 - q * 6, b.w - 4, 1, c);
      L.push(st === "working" ? line.loop("opacity", { from: 0.3, to: 1, period: 700 + ((q * 137 + b.i * 61) % 600), easing: "ease-in-out" }) : line.opacity(0.6));
    }
    if (st === "blocked") L.push(r(b.x + Math.floor(b.w / 2) - 2, b.y - 5, 4, 3, C.red).loop("opacity", { from: 0.15, to: 1, period: 480, easing: "linear" }));
    else if (st === "done") L.push(r(b.x + 1, b.y - 3, b.w - 2, 2, C.green));
  }

  // The clock between the displays: a cyan ring with four ticks, and the hands as thin lines.
  {
    const mins = now.getMinutes(), hrs = (now.getHours() % 12) + mins / 60, d = rr * 2;
    const hand = (len, ang) => [rr, rr, rr + Math.sin(ang) * len, rr - Math.cos(ang) * len];
    L.push(div().absolute().left(cx - rr).top(cy - rr).w(d).h(d).rounded_full().border_1().border_color(C.cyan + "aa").bg(C.panel),
      r(cx - 1, cy - rr + 2, 2, 3, C.cyan), r(cx - 1, cy + rr - 5, 2, 3, C.cyan + "88"), r(cx - rr + 2, cy - 1, 3, 2, C.cyan + "88"), r(cx + rr - 5, cy - 1, 3, 2, C.cyan + "88"),
      ...lines(cx - rr, cy - rr, d, d, [hand(rr - 4, (mins / 60) * 2 * Math.PI)], C.cyan, 1.5),
      ...lines(cx - rr, cy - rr, d, d, [hand(Math.max(3, rr - 8), (hrs / 12) * 2 * Math.PI)], C.text, 2),
      r(cx - 1, cy - 1, 3, 3, C.red));
  }

  // The sign under the clock: how many agents need you (red, pulsing). Nothing when nobody does; the board has the rest.
  if (Lo.sign && (opts.needYou ?? 0) > 0) {
    const { x, y, w, h } = Lo.sign, n = opts.needYou;
    L.push(pulse(frame(x - 2, y - 2, w + 4, h + 4, C.red), 0.35, 900), r(x, y, w, h, "#1a0508"), ...brackets(x - 4, y - 4, w + 8, h + 8, C.red, 4),
      div().absolute().left(x).top(y).w(w).h(h - 6).flex().items_center().justify_center().font_family("JetBrains Mono").font_bold().text_size(n > 9 ? 13 : 16).text_color(C.red).child(n > 99 ? "99+" : String(n)),
      div().absolute().left(x).top(y + h - 11).w(w).h(9).flex().items_center().justify_center().font_family("JetBrains Mono").font_bold().text_size(6.5).text_color("#fecdd3").child("NEED YOU"));
  }

  // No room for the sign (a narrow office): the count rides on the clock as a small red badge instead.
  if (!Lo.sign && (opts.needYou ?? 0) > 0) {
    const n = opts.needYou, bx = cx + rr - 6, by = cy + rr - 8;
    L.push(pulse(r(bx, by, 12, 10, C.red), 0.4, 900),
      div().absolute().left(bx).top(by).w(12).h(10).flex().items_center().justify_center().font_family("JetBrains Mono").font_bold().text_size(7.5).text_color("#1a0508").child(n > 9 ? "9+" : String(n)));
  }

  // The coolant core stands on the baseboard, left of the rack: a capsule two-thirds full, a bubble rising now and then.
  const cw = Lo.cw;
  L.push(frame(cw + 3, base - 52, 14, 42, C.cyan + "88", C.panel).rounded(4),
    r(cw + 5, base - 36, 10, 24, C.cyan + "33"), r(cw + 5, base - 36, 10, 1, C.cyan),
    frame(cw, base - 10, 20, 10, C.cyan + "55", C.panel), pulse(r(cw + 8, base - 6, 4, 2, C.cyan), 0.3, 1600),
    // Loop values are kept small and relative to a normally placed lane: Herdr doesn't scale loop values by the zoom.
    div().absolute().left(cw + 9).top(base - 36).w(2).h(22).child(r(0, 20, 2, 2, C.ice).loop("top", { from: 20, to: 0, period: 2600, easing: "ease-in" })));

  // The throughput tower in the left corner grows with the work shipped today: one more lit segment at 1, 4, 8, 13, 19 and 26
  // tasks, all green from 30. While someone has waited on you for a long time it runs amber and blinks.
  const shipped = Math.max(0, opts.shipped ?? 0), droop = Boolean(opts.droop);
  const STEPS = [1, 4, 8, 13, 19, 26], lit = 1 + STEPS.filter((n) => shipped >= n).length, done = shipped >= 30;
  const tx = 8, tw = 20, sh = 8, segs = 7, tb = base - 4;
  L.push(frame(tx - 2, tb - segs * (sh + 2) - 4, tw + 4, segs * (sh + 2) + 6, C.cyan + "44", C.panel), r(tx - 4, tb + 2, tw + 8, 1, C.cyan + "88"));
  for (let s = 0; s < segs; s++) {
    const on = s < lit, c = droop ? C.amber : done ? C.green : s === lit - 1 ? C.ice : C.cyan;
    const seg = r(tx, tb - (s + 1) * (sh + 2), tw, sh, on ? c + (s === lit - 1 ? "" : "aa") : C.slate + "55");
    L.push(on && (droop || s === lit - 1) ? pulse(seg, droop ? 0.2 : 0.5, droop ? 900 : 1800) : seg);
  }

  // The tech corner, with the office's load on the rack.
  L.push(...ledWall(Lo.rackX, Lo.rackW, base, Boolean(opts.music), Math.max(0, opts.load ?? 0)));

  // The floor: black, a perspective grid running to a point above the middle of the wall, and a glow at the horizon.
  const fh = H - yH, vx = W / 2, vy = -fh * 0.9;
  const floor = [];
  for (let k = -12; k <= 12; k++) {
    const xb = vx + k * Math.max(40, W / 8);
    const t = (0 - vy) / (fh - vy);
    floor.push([vx + (xb - vx) * t, 0, xb, fh]);
  }
  for (let k = 1; k <= 10; k++) { const y = fh * (k / 10) ** 1.7; floor.push([0, y, W, y]); }
  L.push(r(0, yH, W, fh, C.floor), ...lines(0, yH, W, fh, floor, C.cyan + "1c"), glow(0, yH, W, 18, C.cyan + "18", 180));

  return div().absolute().left(0).top(0).w(W).h(H).overflow_hidden().children(L);
}

// Where each desk stands: x as a fraction of the width, y of the floor. Two staggered columns.
export const SLOTS = [
  [0.27, 0.0], [0.74, 0.1], [0.27, 0.62], [0.74, 0.72], [0.27, 1.0], [0.74, 1.0],
];
