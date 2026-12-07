// The office's cyber pets at work (the Claude crab and its colleagues), in the same pixel rectangles and API the Pond duck
// used. Each keeps its own shape and colours, with a tech finish: a dark visor with glowing eyes, shading and panel seams,
// an antenna, an ID chip whose light shows the mood, metal boots, a graphite laptop and holograms for the moods.
// Herdr draws SVG still, so every motion here is a native .loop():
// no timers, no re-renders, and it only runs while the pet is on screen.
//
// Units are the canvas's, with the origin at the crab's body group. The canvas always
// leaves room on the left for the desk props, so swapping moods never moves the body.
//
//   working  ("stab")    – typing on a laptop, code scrolling by
//   blocked  ("angry")   – waving a claw, a red "!" hologram blinking: needs you
//   waiting  ("scowl")   – same, urgent: two of them blinking faster, claw waving harder
//   done     ("happy")   – claws up, hopping, a green check hologram
//   idle     ("content") – coffee break, eyes closed, steam rising
// Everyone wears an ID chip.

import { div, PathBuilder, Background } from "gpui-kit";

// Native paths for the glossy finish, built once: a rectangle with its corners cut by `cut` of the shorter side (0: square),
// the visor's reflection (a slanted band) and a projector's beam (wide at the top, narrow at the bottom).
const PATHS = new Map();
function cutRect(cut, aspect) {
  const key = `${cut}|${aspect.toFixed(2)}`;
  if (!PATHS.has(key)) {
    const cx = +(cut * Math.min(1, 1 / aspect) * 100).toFixed(2), cy = +(cut * Math.min(1, aspect) * 100).toFixed(2);
    PATHS.set(key, cut
      ? PathBuilder.fill().add_polygon([[`${cx}%`, "0%"], [`${100 - cx}%`, "0%"], ["100%", `${cy}%`], ["100%", `${100 - cy}%`], [`${100 - cx}%`, "100%"], [`${cx}%`, "100%"], ["0%", `${100 - cy}%`], ["0%", `${cy}%`]], true).build()
      : PathBuilder.fill().move_to("0%", "0%").line_to("100%", "0%").line_to("100%", "100%").line_to("0%", "100%").close().build());
  }
  return PATHS.get(key);
}
let GLOSS = null, BEAM = null;
const gloss = () => (GLOSS ??= PathBuilder.fill().add_polygon([["26%", "0%"], ["50%", "0%"], ["30%", "100%"], ["6%", "100%"]], true).build());
const beam = () => (BEAM ??= PathBuilder.fill().add_polygon([["0%", "0%"], ["100%", "0%"], ["64%", "100%"], ["36%", "100%"]], true).build());
// Gradients and fills are native objects that can be reused: each is made once (making one is a host call, the slow part).
const FILLS = new Map();
const grad = (angle, a, b) => {
  const k = `${angle}|${a}|${b}`;
  if (!FILLS.has(k)) FILLS.set(k, Background.linear_gradient(angle, a, b));
  return FILLS.get(k);
};
const solid = (c) => {
  if (!FILLS.has(c)) FILLS.set(c, Background.solid(c));
  return FILLS.get(c);
};

const BODY = "#D97757";   // Claude orange
const SHADE = "#B5593B";  // claws and legs
const EYE = "#2A1A14";
const SCREEN = "#2B2B33";
const BASE = "#9A9CA6";
const CODE = "#F0A58A";
const AMBER = "#F2C94C";
const MUG = "#F4E9DC";
const STEAM = "#FFFFFF";
const BADGE = "#F4E9DC";
const BADGE_TOP = "#8C4A33";
// The tech finish.
const VISOR = "#070b12", METAL = "#111827", CYAN = "#22d3ee", ICE = "#a5f3fc", RED = "#ff4d6d", GREEN = "#34d399", AMB = "#fbbf24";

// One species per agent program: Claude is the orange crab, Codex a blue terminal robot, OpenCode a penguin, Antigravity the rainbow arch,
// Hermes the herald in a gold winged helmet, Copilot its goggled helmet logo, the rest sheep.
const SPECIES = {
  // `visor`: the face gets a dark visor and glowing eyes in `glow`; `antenna`: [x, base y] on the head.
  herald: { body: "#2F3346", shade: "#22263A", eye: "#F5F1E6", badge: "#E8B04A", wings: true, visor: true, glow: "#FDE68A" },
  crab: { body: "#D97757", shade: "#B5593B", eye: "#2A1A14", badge: "#F4E9DC", visor: true, glow: "#67e8f9", antenna: [186, 0] },
  bot: { body: "#5B6CF0", shade: "#4553C9", eye: "#DDE4FF", badge: "#F4E9DC", bot: true, screen: "#1B2140", glyph: "#DDE4FF", legs: [88, 152], legW: 30, antenna: [192, 12] },
  penguin: { body: "#35425E", shade: "#2E3A52", eye: "#1B2130", badge: "#F2A33A", round: true, antenna: [162, 30] },
  arch: { body: "#3186FF", shade: "#E8743B", eye: "#14131f", badge: "#F4E9DC", arch: true, legs: [70, 126], legW: 54, antenna: [160, 10] },
  sheep: { body: "#F1E7D3", shade: "#4A3B33", eye: "#FFFFFF", badge: "#E8744F", face: "#4A3B33", visor: true, glow: "#67e8f9", antenna: [186, 0] },
  // GitHub Copilot, drawn from its logo: a gradient helmet (pink crown, sky-blue goggles, royal-blue chin), violet ear flaps,
  // a dark face with two mint pill eyes. No arms.
  copilot: {
    body: "#6FB0FB", shade: "#384EBD", eye: "#86F7A9", badge: "#F4E9DC", copilot: true, arms: false, plate: "#0E1220", legs: [92, 136], legW: 22,
    col: { cap: "#DE94FE", sky: "#6FB0FB", mid: "#549EFD", blue: "#3C77FD", deep: "#0B57EB", earHi: "#9475FD", ear: "#7C6DFD", earLo: "#665CDE", earBase: "#384EBD", chin: "#1D64FC", chinLo: "#143BA4", navy: "#0A2339" },
  },
};

const AGENTS = [
  { match: (k) => k.includes("hermes"), species: "herald", role: "Chief of Staff" },
  { match: (k) => k.includes("claude"), species: "crab", role: "Staff Engineer" },
  { match: (k) => k.includes("codex"), species: "bot", role: "Code Reviewer" },
  { match: (k) => k.includes("opencode"), species: "penguin", role: "Platform Engineer" },
  { match: (k) => k.includes("antigravity") || k === "agy", species: "arch", role: "Systems Architect" },
  { match: (k) => k.includes("copilot"), species: "copilot", role: "Pair Programmer" },
];

// Copilot's head in body units (250 x 198), traced from the 24x24 logo at ~10.4 units per logo unit.
// [x, y, w, h, colour], back to front: the shell in bands top to bottom (lit from the left), the ear flaps, the chin,
// then the goggle lenses and the face plate, both dark with a navy floor.
const copilotHead = (sp) => {
  const c = sp.col, P = sp.plate;
  return [
    [89, 0, 73, 6, c.cap], [67, 6, 116, 8, c.cap],
    [55, 14, 140, 8, c.sky], [47, 22, 156, 9, c.sky], [38, 31, 158, 21, c.sky], [196, 31, 17, 21, c.mid],
    [30, 52, 172, 28, c.mid], [202, 52, 18, 39, c.deep], [30, 80, 172, 11, c.blue],
    [30, 91, 190, 8, c.blue], [14, 91, 16, 8, c.earHi], [220, 91, 17, 8, c.earHi],
    [4, 99, 47, 9, c.earHi], [199, 99, 47, 9, c.earHi],
    [0, 108, 51, 38, c.ear], [199, 108, 51, 38, c.ear], [0, 108, 8, 38, c.earLo], [242, 108, 8, 38, c.earLo],
    [4, 146, 242, 9, c.earBase],
    [13, 155, 225, 13, c.chin], [13, 155, 14, 13, c.chinLo], [224, 155, 14, 13, c.chinLo],
    [27, 168, 196, 14, c.chin], [27, 178, 29, 4, c.chinLo], [194, 178, 29, 4, c.chinLo],
    [56, 182, 138, 11, c.chin], [56, 189, 34, 4, c.chinLo], [160, 189, 34, 4, c.chinLo],
    [90, 193, 70, 5, c.chinLo],
    [58, 27, 42, 6, P], [48, 33, 62, 49, P], [56, 82, 48, 6, c.navy],
    [150, 27, 42, 6, P], [140, 33, 62, 49, P], [146, 82, 48, 6, c.navy],
    [116, 78, 18, 14, P], [63, 92, 125, 7, P], [51, 99, 148, 52, P],
    [58, 151, 134, 12, P], [78, 163, 94, 8, c.navy], [102, 171, 46, 5, c.navy],
  ];
};
export function agentOf(key) {
  const k = String(key ?? "").toLowerCase();
  return AGENTS.find((a) => a.match(k)) ?? null;
}
export const speciesOf = (key) => agentOf(key)?.species ?? "sheep";

// Antigravity's arch: a smooth bell, warm at the crown (red and orange), cooling through yellow and green to blue feet.
// Built once from thin rows (10 units tall), each blended left to right, so it reads as a soft gradient.
const hexRgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixRgb = (a, b, t) => "#" + hexRgb(a).map((v, i) => Math.round(v + (hexRgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
const ramp = (stops, t) => {
  for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mixRgb(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  return stops.at(-1)[1];
};
// Antigravity: a gradient cube head, a blue-green torso with the Antigravity badge on the chest,
// orange arms and boots. Built from thin rects blended from red/orange at the crown through green to blue.
const HEAD_L = [[0, "#F4723A"], [0.38, "#F6B03A"], [0.7, "#8FCB4F"], [1, "#52C08C"]];
const HEAD_R = [[0, "#F7803A"], [0.35, "#D6C24A"], [0.62, "#7BD07A"], [0.85, "#45B8A8"], [1, "#3186FF"]];
const TORSO = [[0, "#3186FF"], [0.55, "#35A3C4"], [1, "#52C08C"]];
const ARCH = (() => {
  const out = [];
  // Top face of the cube: rows that widen toward the front edge.
  for (let y = 8; y < 44; y += 3) {
    const t = (y - 8) / 36, x0 = 62 - t * 22, x1 = 182 + t * 14;
    for (let k = 0; k < 4; k++) out.push([x0 + ((x1 - x0) / 4) * k, y, (x1 - x0) / 4 + 0.6, 3.6, mixRgb(mixRgb("#FF5A3C", "#FF9A4A", k / 3), "#FFB36A", t * 0.5)]);
  }
  // Front-left face (the arch side) and the wide right face (the face), in 6-unit rows.
  for (let y = 44; y < 134; y += 6) {
    const t = (y - 44) / 90;
    out.push([40, y, 64, 6.6, ramp(HEAD_L, t)]);
    for (let k = 0; k < 4; k++) out.push([104 + k * 23, y, 23.6, 6.6, mixRgb(ramp(HEAD_R, t), ramp(HEAD_L, t), 0.35 - k * 0.1)]);
  }
  out.push([104, 44, 3, 90, "#ffffff55"]);
  // Neck ring and a round torso.
  out.push([64, 132, 122, 10, "#3186FF"], [64, 132, 122, 3, "#6FB2FF"]);
  for (let y = 142; y < 208; y += 6) out.push([68, y, 114, 6.6, ramp(TORSO, (y - 142) / 66)]);
  // The Antigravity logo sits straight on the suit (no plate), to the right and a little higher, with a thin pale halo.
  const logo = [[134, 156, 8, 3, "#FC413D"], [131, 159, 14, 3, "#F5A83A"], [128, 162, 20, 3, "#9BCB4E"], [126, 165, 8, 12, "#3186FF"], [142, 165, 8, 12, "#3186FF"], [130, 165, 16, 3, "#3186FF"]];
  for (const [x, y, w, h] of logo) out.push([x - 2, y - 2, w + 4, h + 4, "#eaf6ffcc"]);
  for (const l of logo) out.push(l);
  return out;
})();

const runs = (inside, x0, x1, y0, y1, g, color) => {
  const out = [];
  for (let y = y0; y < y1; y += g) {
    let start = null;
    for (let x = x0; x <= x1 + g; x += g) {
      const on = x <= x1 && inside(x + g / 2, y + g / 2);
      if (on && start === null) start = x;
      if (!on && start !== null) { out.push([start, y, x - start, g + 0.4, typeof color === "function" ? color(y) : color]); start = null; }
    }
  }
  return out;
};
const inPenguin = (x, y) => (x - 125) ** 2 + (y - 112) ** 2 <= 92 ** 2;
const inPenguinFace = (x, y) => (x - 98) ** 2 + (y - 90) ** 2 <= 40 ** 2 || (x - 152) ** 2 + (y - 90) ** 2 <= 40 ** 2 || ((x - 125) / 64) ** 2 + ((y - 152) / 50) ** 2 <= 1;
const PENGUIN_COAT = [[0, "#4A5B80"], [0.5, "#35425E"], [1, "#262F44"]];
const PENGUIN = [
  ...runs(inPenguin, 30, 220, 18, 206, 5, (y) => ramp(PENGUIN_COAT, (y - 20) / 184)),
  ...runs((x, y) => inPenguin(x, y) && (x - 131) ** 2 + (y - 118) ** 2 > 92 ** 2, 30, 220, 18, 206, 5, "#6479A3"),
  ...runs((x, y) => inPenguin(x, y) && inPenguinFace(x, y), 30, 220, 40, 206, 5, (y) => (y > 178 ? "#E4DFD3" : "#F7F4EC")),
  [117, 10, 10, 12, "#4A5B80"], [127, 4, 8, 12, "#4A5B80"],
];
const PENGUIN_FEET = [[66, 206, 48, 12, "#F5A623"], [136, 206, 48, 12, "#F5A623"]];

// Hermes: a gold helmet across the top of the head and a white wing on each side of it, flapping (fast when cheering or alarmed).
// The wings stay inside the body group's 250 units so nothing is clipped.
const GOLD = "#E8B04A", GOLD_DARK = "#B8862E", FEATHER = "#F5F1E6", FEATHER_SHADE = "#C9C3B4";
function heraldHelmet(rect, motion, px, { cheer, typing, urging, fast = (ms) => ms }) {
  const wing = (side) => {
    const x = (v, w) => (side < 0 ? v : 250 - v - w);
    return div().absolute().left(0).top(0).w(px(1)).h(px(1))
      .child(rect(x(0, 25), 2, 25, 10, FEATHER))
      .child(rect(x(5, 20), 12, 20, 10, FEATHER))
      .child(rect(x(11, 14), 22, 14, 8, FEATHER_SHADE));
  };
  const period = cheer || urging ? 240 : typing ? fast(520) : 1100;
  const flap = (el) => motion(el, "top", { from: px(0), to: px(-5), period, easing: "ease-in-out" });
  return [
    rect(25, 0, 200, 24, GOLD),
    rect(25, 24, 200, 6, GOLD_DARK),
    rect(115, 0, 20, 24, "#F4CB6E"),
    flap(wing(-1)),
    flap(wing(1)),
  ];
}

const ROOM = 118; // desk props reach left of the body group
const WIDTH = ROOM + 250;
const HEIGHT = 240;
const BOB = { period: 1200, easing: "ease-out" };

export const BLOCKED_SCOWL = 60 * 1000;
export const IDLE_SNOOZE = 120 * 1000;
export const IDLE_URGE = 300 * 1000;

export function mood(status, waited = 0) {
  if (status === "working") return "stab";
  if (status === "blocked") return waited < BLOCKED_SCOWL ? "angry" : "scowl";
  if (status === "done") return "happy";
  if (status === "idle") {
    if (waited >= IDLE_URGE) return "urge";
    if (waited >= IDLE_SNOOZE) return "snooze";
  }
  return "content";
}

export const duckWidth = (height) => Math.round((height * WIDTH) / HEIGHT);
// Where the body's middle sits across the canvas (0..1): other figures centre here.
export const DUCK_CENTER = (ROOM + 125) / WIDTH;

// The moods a figure set can pick, in the order the editor shows them.
export const MOODS = [
  { id: "stab", label: "Typing" },
  { id: "angry", label: "Waving" },
  { id: "scowl", label: "Waving, urgent" },
  { id: "happy", label: "Celebrating" },
  { id: "content", label: "Coffee break" },
  { id: "snooze", label: "Snoozing" },
  { id: "urge", label: "Urge / Wake up" },
];

export function duck(status, height, waited = 0) {
  return duckMood(mood(status, waited), height);
}

// One mood; `still` draws it without any motion.
// `pace` (1 to 2) speeds the typing up when more is going on at the desk (sub-agents, shell jobs).
export function duckMood(m, height, { still = false, species = "crab", pace = 1 } = {}) {
  const fast = (ms) => Math.round(ms / Math.max(1, Math.min(2, pace)));
  const sp = SPECIES[species] ?? SPECIES.crab;
  const BODY = sp.body, SHADE = sp.shade, EYE = sp.visor ? sp.glow : sp.eye, BADGE = sp.badge;
  const s = height / HEIGHT;
  const motion = (el, prop, policy) => (still ? el : el.loop(prop, policy));
  const px = (v) => v * s;
  const rect = (x, y, w, h, color) => div().absolute().left(px(x)).top(px(y)).w(px(w)).h(px(h)).bg(color);
  // The finer finish (halos, reflections, rim lights, beams, scanlines) only where it can be seen: desks, not interns or list rows.
  // It also keeps a busy floor's render under Herdr's time limit.
  const fancy = height >= 30;
  // A path filled with a colour or a gradient, in a box at (x, y); `shape` is the cut-corner rectangle.
  const paint = (x, y, w, h, path, bg) => div().absolute().left(px(x)).top(px(y)).w(px(w)).h(px(h))
    .child(window.paint_path(path, bg).absolute().left(0).top(0).size_full());
  // Small figures get plain blocks in `flat` (or nothing) instead: the gradient can't be seen there, and each path costs.
  const shape = (x, y, w, h, bg, cut = 0, flat = null) => (fancy ? paint(x, y, w, h, cutRect(cut, w / h), bg) : flat ? rect(x, y, w, h, flat) : div().absolute());
  // Claws and legs: lit on the left, dark on the right, corners cut, a faint highlight.
  const limb = (x, y, w, h) => shape(x, y, w, h, grad(90, mixRgb(SHADE, "#ffffff", 0.28), mixRgb(SHADE, "#000000", 0.35)), 0.22, SHADE)
    .when(fancy, (el) => el.child(div().absolute().left(px(w * 0.22)).top(px(5)).w(px(Math.max(2, w * 0.18))).h(px(h - 14)).bg("#ffffff26")));
  // Glowing eyes: a soft halo and a brighter ring behind each one.
  const glowy = fancy && Boolean(sp.visor || sp.bot || sp.copilot);
  const er = (x, y, w, h, c) => (glowy && c === EYE
    ? div().absolute().left(0).top(0).w(px(1)).h(px(1)).child(rect(x - 7, y - 7, w + 14, h + 14, c + "24")).child(rect(x - 3, y - 3, w + 6, h + 6, c + "4d")).child(rect(x, y, w, h, c))
    : rect(x, y, w, h, c));
  // A hologram: its content over a faint fill with scanlines and a halo, and a beam from a small emitter on the floor.
  const holo = (x, y, w, h, c, kids) => !fancy ? div().absolute().left(0).top(0).w(px(1)).h(px(1)).child(rect(x, y, w, h, c + "1c")).children(kids) : div().absolute().left(0).top(0).w(px(1)).h(px(1))
    .child(paint(x + w * 0.12, y + h, w * 0.76, Math.max(4, 194 - y - h), beam(), grad(0, c + "44", c + "0c")))
    .child(rect(x + w / 2 - 12, 194, 24, 4, c)).child(rect(x + w / 2 - 20, 198, 40, 3, c + "55"))
    .child(rect(x - 6, y - 6, w + 12, h + 12, c + "12")).child(rect(x, y, w, h, c + "1c"))
    .children(kids)
    .children(Array.from({ length: Math.floor(h / 8) }, (_, i) => rect(x, y + 5 + i * 8, w, 2, "#0000004d")));
  const aura = sp.glow ?? (sp.copilot ? sp.eye : CYAN);
  const shine = (x, y, w, h, a = "#ffffff1f") => (fancy ? [paint(x, y, w, h, gloss(), solid(a))] : []);

  const typing = m === "stab";
  const waving = m === "angry" || m === "scowl";
  const urgent = m === "scowl";
  const cheer = m === "happy";
  const rest = m === "content" || m === "snooze" || m === "urge";
  const snoozing = m === "snooze";
  const urging = m === "urge";

  // Eyes: open slots; arches when cheering; closed lines on a break.
  const arch = (x, y) => [er(x, y + 5, 10, 15, EYE), er(x + 25, y + 5, 10, 15, EYE), er(x + 5, y, 25, 10, EYE)];
  const eyes = cheer
    ? [...arch(48, 52), ...arch(157, 52)]
    : urging
      ? [er(52, 38, 26, 34, EYE), er(152, 38, 26, 34, EYE), er(56, 42, 10, 12, sp.visor ? VISOR : "#ffffff"), er(156, 42, 10, 12, sp.visor ? VISOR : "#ffffff"), er(194, 28, 10, 14, "#89dceb"), er(196, 22, 6, 6, "#89dceb")]
      : rest
        ? [er(52, 66, 36, 8, EYE), er(152, 66, 36, 8, EYE)]
        : sp.bot
          ? [er(64, 48, 12, 12, EYE), er(76, 60, 12, 12, EYE), er(88, 72, 12, 12, EYE), er(76, 84, 12, 12, EYE), er(64, 96, 12, 12, EYE), motion(er(120, 90, 38, 10, EYE), "opacity", { from: 0.15, to: 1, period: 600, easing: "linear" })]
          : [er(55, 42, 20, 30, EYE), er(164, 42, 20, 30, EYE)];

  // Antigravity: big glossy eyes with blush on the wide face, .
  const WH = "#ffffff";
  const archFace = cheer
    ? [rect(122, 80, 24, 7, EYE), rect(127, 73, 14, 7, EYE), rect(164, 80, 24, 7, EYE), rect(169, 73, 14, 7, EYE)]
    : urging
      ? [rect(122, 62, 26, 34, EYE), rect(162, 62, 26, 34, EYE), rect(126, 66, 10, 10, WH), rect(166, 66, 10, 10, WH), rect(198, 52, 8, 12, "#89dceb")]
      : rest
        ? [rect(122, 84, 26, 7, EYE), rect(162, 84, 26, 7, EYE)]
        : [rect(122, 66, 24, 32, EYE), rect(162, 66, 24, 32, EYE), rect(127, 91, 14, 7, "#2a6fdc"), rect(167, 91, 14, 7, "#2a6fdc"), rect(128, 70, 9, 9, WH), rect(168, 70, 9, 9, WH)];
  const roundFace = [
    ...(cheer
      ? [rect(84, 80, 6, 10, EYE), rect(102, 80, 6, 10, EYE), rect(88, 74, 16, 6, EYE), rect(144, 80, 6, 10, EYE), rect(162, 80, 6, 10, EYE), rect(148, 74, 16, 6, EYE)]
      : urging
        ? [rect(84, 64, 22, 30, EYE), rect(144, 64, 22, 30, EYE), rect(88, 68, 8, 8, WH), rect(148, 68, 8, 8, WH), rect(174, 52, 8, 12, "#89dceb")]
        : rest
          ? [rect(84, 84, 24, 5, EYE), rect(144, 84, 24, 5, EYE)]
          : [rect(86, 68, 20, 28, EYE), rect(146, 68, 20, 28, EYE), rect(89, 71, 8, 8, WH), rect(149, 71, 8, 8, WH), rect(99, 87, 4, 4, "#ffffffaa"), rect(159, 87, 4, 4, "#ffffffaa")]),
    rect(114, 100, 22, 7, "#F5A623"), rect(118, 107, 14, 6, "#E0861C"), rect(62, 102, 18, 8, "#F49AA8"), rect(170, 102, 18, 8, "#F49AA8"),
  ];
  // Copilot: the logo's two upright pill eyes, low in the face plate.
  const pill = (x) => [er(x + 3, 117, 14, 4, EYE), er(x, 121, 20, 30, EYE), er(x + 3, 151, 14, 4, EYE)];
  const smile = (c) => [er(c - 12, 132, 7, 12, EYE), er(c - 7, 125, 14, 8, EYE), er(c + 5, 132, 7, 12, EYE)];
  const copilotFace = !sp.copilot ? [] : cheer
    ? [...smile(99), ...smile(151)]
    : urging
      ? [er(86, 112, 26, 42, EYE), er(138, 112, 26, 42, EYE), er(94, 124, 10, 14, sp.plate), er(146, 124, 10, 14, sp.plate), er(214, 60, 8, 12, "#89dceb"), er(216, 54, 4, 6, "#89dceb")]
      : rest
        ? [er(87, 134, 24, 6, EYE), er(139, 134, 24, 6, EYE)]
        : [...pill(89), ...pill(141)];
  const eyes2 = sp.arch
    ? [...archFace, rect(116, 104, 22, 8, "#ef6a7e"), rect(170, 104, 22, 8, "#ef6a7e")]
    : sp.round
      ? roundFace
      : sp.copilot
        ? copilotFace
        : eyes;

  // Claws. Typing: they alternate. Waving: the right one waves up. Cheering: both flap high.
  const [LX, RX, CW] = sp.arch ? [26, 194, 30] : sp.round ? [16, 208, 26] : [0, 225, 25];
  let leftClaw = limb(LX, 122, CW, 40, SHADE);
  let rightClaw = limb(RX, 122, CW, 40, SHADE);
  if (typing) {
    leftClaw = motion(limb(LX, 122, CW, 40, SHADE), "top", { from: px(122), to: px(110), period: fast(240), easing: "ease-in-out" });
    rightClaw = motion(limb(RX, 122, CW, 40, SHADE), "top", { from: px(110), to: px(122), period: fast(240), easing: "ease-in-out" });
  } else if (waving) {
    rightClaw = motion(limb(RX, 55, CW, 85, SHADE), "top", { from: px(48), to: px(66), period: urgent ? 260 : 480, easing: "ease-in-out" });
  } else if (cheer) {
    leftClaw = motion(limb(LX, 60, CW, 80, SHADE), "top", { from: px(50), to: px(70), period: 300, easing: "ease-in-out" });
    rightClaw = motion(limb(RX, 60, CW, 80, SHADE), "top", { from: px(70), to: px(50), period: 300, easing: "ease-in-out" });
  } else if (urging) {
    leftClaw = motion(limb(LX, 120, CW, 40, SHADE), "top", { from: px(120), to: px(112), period: 180, easing: "ease-in-out" });
    rightClaw = motion(limb(RX, 112, CW, 40, SHADE), "top", { from: px(112), to: px(120), period: 180, easing: "ease-in-out" });
  }

  // Desk props in the room on the left.
  let props = null;
  if (typing) {
    // Sitting behind a MacBook: we see the silver lid with its glowing apple, the screen's light on the face.
    // Copilot's eyes sit low in its face, so it gets a lower lid and peeks over it.
    const SILVER = "#1f2a37", EDGE = "#0b1118", DECK = "#2a3646";
    const lidTop = sp.copilot ? 158 : 100, lidH = 188 - lidTop;
    const glow = motion(rect(40, sp.copilot ? 99 : 56, 170, 44, CYAN).opacity(0.14), "opacity", { from: 0.06, to: 0.22, period: fast(900), easing: "ease-in-out" });
    // The lid shows the maker's logo: the white apple, or for Antigravity its rainbow arch.
    const lid = sp.arch
      ? div().absolute().left(0).top(0).w(1).h(1)
        .child(rect(120, 130, 12, 4, "#FC413D")).child(rect(116, 134, 20, 4, "#F5A83A")).child(rect(112, 138, 28, 4, "#9BCB4E"))
        .child(rect(110, 142, 10, 12, "#3186FF")).child(rect(132, 142, 10, 12, "#3186FF")).child(rect(114, 142, 24, 4, "#3186FF"))
      : sp.copilot
        ? div().absolute().left(0).top(0).w(1).h(1)
          .child(rect(124, 163, 4, 3, ICE)).child(rect(118, 166, 16, 3, ICE)).child(rect(116, 169, 20, 9, ICE))
          .child(rect(118, 178, 16, 4, ICE)).child(rect(132, 169, 4, 4, SILVER))
        : div().absolute().left(0).top(0).w(1).h(1)
          .child(rect(126, 128, 6, 4, ICE)).child(rect(114, 134, 24, 4, ICE)).child(rect(110, 138, 32, 12, ICE))
          .child(rect(114, 150, 24, 6, ICE)).child(rect(138, 138, 6, 6, SILVER));
    const apple = motion(lid, "opacity", { from: 0.55, to: 1, period: 1400, easing: "ease-in-out" });
    props = div().absolute().left(0).top(0).w(px(1)).h(px(1))
      .child(glow)
      .child(shape(36, lidTop, 178, lidH, grad(180, "#2f3e53", "#101823"), 0.03, SILVER)).child(rect(40, lidTop, 170, 3, CYAN)).child(rect(36, 184, 178, 4, EDGE))
      .child(sp.copilot ? rect(108, 156, 36, 30, ICE + "22") : rect(100, 118, 52, 46, ICE + "1c"))
      .child(rect(36, lidTop + 4, 4, lidH - 8, "#34445a")).child(rect(210, lidTop + 4, 4, lidH - 8, EDGE))
      .child(apple)
      .child(rect(22, 188, 206, 10, DECK)).child(rect(22, 188, 206, 2, "#4b5d75")).child(rect(22, 198, 206, 4, CYAN + "88"));
  } else if (waving) {
    // a red "!" hologram in a thin frame, two when urgent
    const bar = (x) => holo(x - 14, 0, 44, 92, RED, [rect(x - 14, 0, 44, 3, RED), rect(x - 14, 89, 44, 3, RED), rect(x - 14, 0, 3, 92, RED + "aa"), rect(x + 27, 0, 3, 92, RED + "aa"),
      rect(x, 12, 16, 46, RED), rect(x, 66, 16, 14, RED)]);
    const mark = div().absolute().left(0).top(0).w(px(1)).h(px(1)).children(urgent ? [bar(-96), bar(-50)] : [bar(-74)]);
    props = motion(mark, "opacity", { from: 0.25, to: 1, period: urgent ? 280 : 560, easing: "linear" });
  } else if (cheer) {
    // a green check hologram, sparks blinking around it
    const check = [rect(-96, 64, 14, 14, GREEN), rect(-84, 76, 14, 14, GREEN), rect(-72, 64, 14, 14, GREEN), rect(-60, 52, 14, 14, GREEN), rect(-48, 40, 14, 14, GREEN)];
    const box = [holo(-110, 22, 92, 88, GREEN, [rect(-110, 22, 92, 3, GREEN), rect(-110, 107, 92, 3, GREEN), rect(-110, 22, 3, 88, GREEN + "99"), rect(-21, 22, 3, 88, GREEN + "99")])];
    const sparks = motion(div().absolute().left(0).top(0).w(px(1)).h(px(1)).children([rect(-118, 8, 10, 10, CYAN), rect(-26, 116, 10, 10, CYAN), rect(-62, 2, 8, 8, ICE)]), "opacity", { from: 0.1, to: 1, period: 420, easing: "ease-in-out" });
    props = div().absolute().left(0).top(0).w(px(1)).h(px(1)).children([...box, ...check]).child(sparks);
  } else if (rest) {
    if (urging) {
      // an amber warning hologram shaking, with sound bars on both sides
      const sign = [rect(-64, 96, 12, 10, AMB), rect(-72, 106, 28, 12, AMB), rect(-80, 118, 44, 12, AMB), rect(-88, 130, 60, 12, AMB), rect(-96, 142, 76, 14, AMB),
        rect(-62, 112, 8, 18, VISOR), rect(-62, 134, 8, 6, VISOR)];
      const waves = [rect(-108, 112, 4, 30, AMB), rect(-116, 104, 4, 46, AMB + "88"), rect(-12, 112, 4, 30, AMB), rect(-4, 104, 4, 46, AMB + "88")];
      const signEl = motion(holo(-102, 88, 88, 72, AMB, sign), "left", { from: px(-3), to: px(3), period: 100, easing: "linear" });
      const wavesEl = motion(div().absolute().left(0).top(0).w(px(1)).h(px(1)).children(waves), "opacity", { from: 0.2, to: 1, period: 200, easing: "linear" });
      props = div().absolute().left(0).top(0).w(px(1)).h(px(1)).child(signEl).child(wavesEl);
    } else if (snoozing) {
      const z = (x, y, w, col) => [
        rect(x, y, w, Math.max(2, Math.round(w * 0.22)), col),
        rect(x + Math.round(w * 0.52), y + Math.round(w * 0.22), Math.max(2, Math.round(w * 0.26)), Math.max(2, Math.round(w * 0.26)), col),
        rect(x + Math.round(w * 0.24), y + Math.round(w * 0.48), Math.max(2, Math.round(w * 0.26)), Math.max(2, Math.round(w * 0.26)), col),
        rect(x, y + Math.round(w * 0.74), w, Math.max(2, Math.round(w * 0.22)), col),
      ];
      const zzz = motion(
        div().absolute().left(0).top(0).w(px(1)).h(px(1)).children([
          ...z(-72, 84, 16, ICE),
          ...z(-52, 54, 22, "#67e8f9"),
          ...z(-28, 20, 28, CYAN),
        ]),
        "top", { from: px(0), to: px(-16), period: 1800, easing: "ease-out" }
      );
      props = div().absolute().left(0).top(0).w(px(1)).h(px(1))
        .child(zzz)
        .child(rect(-86, 132, 56, 54, "#1f2a37")).child(rect(-86, 132, 56, 3, "#4b5d75"))
        .child(rect(-30, 142, 16, 28, "#1f2a37"))
        .child(rect(-86, 162, 56, 5, CYAN + "66"))
        .child(rect(-76, 142, 36, 8, "#3c3836"));
    } else {
      const steam = motion(div().absolute().left(0).top(0).w(px(1)).h(px(1))
        .child(rect(-76, 96, 8, 28, ICE)).child(rect(-56, 84, 8, 36, ICE)), "opacity", { from: 0.1, to: 0.8, period: 1500, easing: "ease-in-out" });
      props = div().absolute().left(0).top(0).w(px(1)).h(px(1))
        .child(steam)
        .child(rect(-86, 132, 56, 54, "#1f2a37")).child(rect(-86, 132, 56, 3, "#4b5d75"))
        .child(rect(-30, 142, 16, 28, "#1f2a37"))
        .child(rect(-86, 162, 56, 5, CYAN))
        .child(rect(-76, 142, 36, 8, "#6B3F2A"));
    }
  }

  // The body group: everything but the legs. It bobs, or hops when cheering.
  let group = div().absolute().left(px(ROOM)).top(0).w(px(250)).h(px(207))
    .when(sp.arms !== false, (el) => el.child(leftClaw).child(rightClaw))
    // a glossy body lit from the top left, corners cut; a bright top edge, a rim light from the monitors on the right,
    // a panel seam, three vents and two rivets
    .when(!sp.bot && !sp.arch && !sp.round && !sp.copilot, (el) => el
      .child(shape(25, 0, 200, 200, grad(135, mixRgb(BODY, "#ffffff", 0.24), mixRgb(BODY, SHADE, 0.8)), 0.09, BODY))
      .child(rect(43, 0, 164, 3, mixRgb(BODY, "#ffffff", 0.5))).child(rect(25, 20, 3, 160, mixRgb(BODY, "#ffffff", 0.3)))
      .child(rect(222, 20, 3, 160, aura + "aa")).child(rect(226, 30, 2, 140, aura + "33"))
      .child(rect(31, 100, 188, 3, SHADE)).child(rect(31, 103, 188, 2, mixRgb(BODY, "#ffffff", 0.18)))
      .children([0, 1, 2].map((i) => rect(46, 128 + i * 12, 44, 5, SHADE)))
      .child(rect(36, 184, 6, 6, mixRgb(BODY, "#ffffff", 0.35))).child(rect(208, 184, 6, 6, mixRgb(BODY, "#ffffff", 0.35))))
    .when(Boolean(sp.arch), (el) => el.children(ARCH.map(([x, y, w, h, c]) => rect(x, y, w, h, c)))
      .children(shine(104, 44, 92, 88)).child(rect(197, 46, 3, 86, CYAN + "aa")).child(rect(64, 10, 110, 3, "#ffffff55")))
    .when(Boolean(sp.round), (el) => el.children(PENGUIN.map(([x, y, w, h, c]) => rect(x, y, w, h, c)))
      .child(shape(58, 34, 34, 14, solid("#ffffff2e"), 0.4)).child(rect(64, 52, 12, 6, "#ffffff1f"))
      .children([[215, 92, 3, 40], [211, 70, 3, 22], [211, 132, 3, 22], [204, 52, 3, 18], [204, 154, 3, 18]].map(([x, y, w, h]) => rect(x, y, w, h, CYAN + "99"))))
    .when(Boolean(sp.bot), (el) => el
      .child(rect(25, 24, 200, 104, BODY)).child(rect(55, 2, 56, 30, BODY)).child(rect(122, 0, 64, 34, BODY)).child(rect(176, 12, 40, 24, BODY))
      .child(rect(25, 128, 200, 72, BODY)).child(rect(40, 30, 34, 10, "#8E9CFF"))
      .child(shape(25, 24, 200, 176, grad(135, "#ffffff2e", "#0000004d")))
      .child(rect(222, 28, 3, 168, CYAN + "aa"))
      .child(shape(46, 36, 158, 78, grad(180, "#2a3577", sp.screen), 0.06, sp.screen)).children(shine(46, 36, 158, 78, "#ffffff0f"))
      .child(shape(96, 142, 58, 40, grad(180, "#2a3577", sp.screen), 0.1, sp.screen))
      .child(rect(104, 150, 8, 8, sp.glyph)).child(rect(112, 158, 8, 8, sp.glyph)).child(rect(104, 166, 8, 8, sp.glyph)).child(rect(126, 164, 20, 6, sp.glyph)))
    .when(Boolean(sp.ears), (el) => el.child(rect(25, 0, 42, 38, SHADE)).child(rect(183, 0, 42, 38, SHADE)))
    .when(Boolean(sp.patch), (el) => el.child(rect(40, 32, 56, 60, sp.patch)).child(rect(146, 32, 56, 60, sp.patch)))
    .when(Boolean(sp.face), (el) => el.child(rect(64, 22, 112, 88, sp.face)).child(rect(14, 40, 26, 18, sp.face)).child(rect(200, 40, 26, 18, sp.face)))
    .when(Boolean(sp.wings), (el) => el.children(heraldHelmet(rect, motion, px, { cheer, typing, urging, fast })))
    .when(Boolean(sp.copilot), (el) => el.children(copilotHead(sp).map(([x, y, w, h, c]) => rect(x, y, w, h, c)))
      .children([...shine(48, 33, 62, 49, "#ffffff24"), ...shine(140, 33, 62, 49, "#ffffff24")])
      .child(rect(56, 38, 10, 5, "#ffffff8c")).child(rect(148, 38, 10, 5, "#ffffff8c"))
      .child(rect(220, 96, 3, 50, CYAN + "aa")).child(rect(232, 106, 3, 36, CYAN + "66")))
    // the visor: a dark band across the face with a thin frame and a sheen; the eyes glow inside it, a light sweeps it while typing
    .when(Boolean(sp.visor), (el) => el
      .child(shape(32, 28, 186, 58, solid(sp.glow + "55"), 0.2, sp.glow + "55"))
      .child(shape(35, 31, 180, 52, grad(180, "#132438", VISOR), 0.2, VISOR))
      .child(rect(52, 31, 146, 2, sp.glow + "99")))
    .children(eyes2)
    .when(Boolean(sp.visor), (el) => el.children(shine(40, 31, 170, 52, "#ffffff14")))
    .when(Boolean(sp.visor) && typing && !still, (el) => el.child(div().absolute().left(px(40)).top(px(35)).w(px(170)).h(px(44)).overflow_hidden()
      .child(motion(rect(0, 0, 12, 44, sp.glow + "33"), "left", { from: px(0), to: px(158), period: fast(1100), easing: "linear" }))))
    .when(Boolean(sp.antenna), (el) => {
      const [ax, ay] = sp.antenna, tip = rect(ax - 6, ay - 30, 16, 10, waving ? RED : cheer ? GREEN : sp.glow ?? CYAN);
      const lamp = div().absolute().left(0).top(0).w(px(1)).h(px(1)).child(rect(ax - 12, ay - 36, 28, 22, (waving ? RED : cheer ? GREEN : sp.glow ?? CYAN) + "30")).child(tip);
      return el.child(rect(ax, ay - 22, 5, 22, SHADE)).child(rect(ax - 3, ay - 4, 11, 4, METAL))
        .child(still ? lamp : lamp.loop("opacity", { from: 0.3, to: 1, period: waving ? 300 : 1400, easing: "ease-in-out" }));
    })
    // an ID chip on a lanyard at the right side of the chest: a status light (the mood's colour) and a barcode
    .when(!sp.bot && !sp.arch && !sp.round && !sp.copilot, (el) => {
      const led = rect(170, 132, 10, 8, waving ? RED : cheer ? GREEN : typing ? CYAN : urging ? AMB : "#64748b");
      return el.child(rect(181, 82, 6, 38, METAL)).child(shape(163, 120, 42, 56, grad(180, "#263446", "#0b1118"), 0.12, METAL)).child(rect(167, 120, 34, 3, CYAN)).child(rect(167, 173, 34, 3, CYAN + "55"))
        .child(still || !(typing || waving) ? led : led.loop("opacity", { from: 0.3, to: 1, period: waving ? 300 : 700, easing: "linear" }))
        .children([[169, 3], [174, 2], [178, 4], [184, 2], [188, 3], [193, 2], [197, 3]].map(([x, w]) => rect(x, 152, w, 14, ICE + "aa")));
    })
    .when(Boolean(props), (el) => el.child(props));
  // Codex's bot and the penguin: a small chest core in the mood's colour.
  if (sp.bot || sp.round) group = group.child(rect(sp.round ? 116 : 166, sp.round ? 168 : 150, 18, 14, METAL))
    .child(rect(sp.round ? 120 : 170, sp.round ? 171 : 153, 10, 8, waving ? RED : cheer ? GREEN : typing ? CYAN : urging ? AMB : "#64748b"));
  group = cheer
    ? motion(group, "top", { from: 0, to: px(-18), period: 300, easing: "ease-in-out" })
    : urging
      ? motion(group, "top", { from: 0, to: px(3), period: 160, easing: "linear" })
      : snoozing
        ? motion(group, "top", { from: 0, to: px(8), period: 1800, easing: "ease-in-out" })
        : motion(group, "top", { from: 0, to: px(typing ? 3 : 7), ...(typing ? { period: fast(480), easing: "ease-in-out" } : BOB) });

  // Four little legs.
  let legs = sp.round
    ? PENGUIN_FEET.map(([x, y, w, h, c], i) => (cheer ? motion(rect(ROOM + x, y, w, h, c), "top", { from: px(i % 2 ? y - 8 : y), to: px(i % 2 ? y : y - 8), period: 600, easing: "ease-in-out" }) : rect(ROOM + x, y, w, h, c)))
    : (sp.legs ?? [45, 90, 145, 190]).map((x) => limb(ROOM + x, 200, sp.legW ?? 22, 40)
      .child(shape(-2, 26, (sp.legW ?? 22) + 4, 14, grad(180, "#5b6f8a", "#0b1118"), 0.2, METAL))
      .child(rect(0, 26, sp.legW ?? 22, 3, CYAN + "cc")));
  if (cheer && !sp.round) legs = legs.map((l, i) => motion(l, "top", { from: px(i % 2 ? 194 : 200), to: px(i % 2 ? 200 : 194), period: 600, easing: "ease-in-out" }));
  const pool = shape(ROOM + 14, 222, 222, 18, grad(0, aura + "40", aura + "00"));
  const whole = div().absolute().left(0).top(0).w(px(WIDTH)).h(px(HEIGHT)).when(fancy, (el) => el.child(pool)).children(legs).child(group);

  return div().relative().flex_none().w(px(WIDTH)).h(px(HEIGHT)).child(whole);
}
