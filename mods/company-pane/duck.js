// The agents as tech units: an armoured helmet with a glowing visor, an antenna, a torso with a status core and a hover pad,
// in the same rectangles and API the Pond duck used. Each program keeps its colour and its visor glyph, so it is still
// recognisable: Claude coral, Copilot's mint pill eyes, Codex's ">_" prompt, Antigravity's arch, Hermes in gold.
// Herdr draws SVG still, so every motion here is a native .loop(): no timers, no re-renders, and it only runs while
// the unit is on screen.
//
// Units are the canvas's, with the origin at the unit's body group. The canvas always leaves room on the left for the
// holograms, so swapping moods never moves the body.
//
//   working  ("stab")    – typing at a holo terminal, code streaming, the visor scanning
//   blocked  ("angry")   – a red alert hologram blinking, an arm waving: needs you
//   waiting  ("scowl")   – same, urgent: two alerts blinking faster, the arm waving harder
//   done     ("happy")   – arms up, hopping, a green check hologram
//   idle     ("content") – standby: visor dimmed, a power cell recharging
//   snooze               – powered down: visor dark, Zs drifting up
//   urge                 – wake-up alarm: eyes wide, an amber warning shaking

import { div } from "gpui-kit";

const SHELL = "#070d14"; // the armour
const VISOR = "#02060a";
const RED = "#ff4d6d", GREEN = "#34d399", AMBER = "#fbbf24", CYAN = "#22d3ee", SLATE = "#334155";

// One species per agent program (the names stay those of the old creatures, so saved figure sets still match):
// `accent` frames the unit, `accent2` lights the crest and ear nodes, `eye` is the visor's glyph colour.
const SPECIES = {
  herald: { accent: "#E8B04A", accent2: "#F5F1E6", eye: "#F5F1E6", glyph: "slits", wings: true },
  crab: { accent: "#D97757", accent2: "#F0A58A", eye: "#FFD8C7", glyph: "slits" },
  bot: { accent: "#5B6CF0", accent2: "#8E9CFF", eye: "#DDE4FF", glyph: "prompt" },
  penguin: { accent: "#7D8FB8", accent2: "#F5A623", eye: "#F7F4EC", glyph: "round" },
  arch: { accent: "#3186FF", accent2: "#F6A03A", eye: "#ffffff", glyph: "arch" },
  sheep: { accent: "#94A3B8", accent2: "#E2E8F0", eye: "#E2E8F0", glyph: "slits" },
  // GitHub Copilot: the logo's blue helmet with a violet crown, two upright mint pill eyes, and no arms.
  copilot: { accent: "#549EFD", accent2: "#DE94FE", eye: "#86F7A9", glyph: "pills", arms: false },
};

const AGENTS = [
  { match: (k) => k.includes("hermes"), species: "herald", role: "Chief of Staff" },
  { match: (k) => k.includes("claude"), species: "crab", role: "Staff Engineer" },
  { match: (k) => k.includes("codex"), species: "bot", role: "Code Reviewer" },
  { match: (k) => k.includes("opencode"), species: "penguin", role: "Platform Engineer" },
  { match: (k) => k.includes("antigravity") || k === "agy", species: "arch", role: "Systems Architect" },
  { match: (k) => k.includes("copilot"), species: "copilot", role: "Pair Programmer" },
];

export function agentOf(key) {
  const k = String(key ?? "").toLowerCase();
  return AGENTS.find((a) => a.match(k)) ?? null;
}
export const speciesOf = (key) => agentOf(key)?.species ?? "sheep";

const ROOM = 118; // the holograms reach left of the body group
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
  { id: "angry", label: "Alert" },
  { id: "scowl", label: "Alert, urgent" },
  { id: "happy", label: "Shipped" },
  { id: "content", label: "Standby" },
  { id: "snooze", label: "Powered down" },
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
  const A = sp.accent, A2 = sp.accent2, EYE = sp.eye;
  const s = height / HEIGHT;
  const motion = (el, prop, policy) => (still ? el : el.loop(prop, policy));
  const px = (v) => v * s;
  const rect = (x, y, w, h, color) => div().absolute().left(px(x)).top(px(y)).w(px(w)).h(px(h)).bg(color);
  // A frame of four strips, `t` units thick, so it scales with the figure (a 1px border would vanish when big).
  const frame = (x, y, w, h, t, c) => [rect(x, y, w, t, c), rect(x, y + h - t, w, t, c), rect(x, y, t, h, c), rect(x + w - t, y, t, h, c)];
  const layer = (children) => div().absolute().left(0).top(0).w(px(1)).h(px(1)).children(children);

  const typing = m === "stab";
  const waving = m === "angry" || m === "scowl";
  const urgent = m === "scowl";
  const cheer = m === "happy";
  const rest = m === "content" || m === "snooze" || m === "urge";
  const snoozing = m === "snooze";
  const urging = m === "urge";
  const core = typing ? A : waving ? RED : cheer ? GREEN : urging ? AMBER : snoozing ? SLATE : A + "66";

  // The visor's glyph: each program's own eyes, closed lines on standby, chevrons when shipped, wide when urged.
  const chevron = (cx, y, c) => [rect(cx - 16, y + 8, 9, 9, c), rect(cx - 7, y, 14, 9, c), rect(cx + 7, y + 8, 9, 9, c)];
  let eyes;
  if (cheer) eyes = [...chevron(94, 58, GREEN), ...chevron(156, 58, GREEN)];
  else if (urging) eyes = [rect(76, 50, 34, 36, AMBER), rect(140, 50, 34, 36, AMBER), rect(84, 58, 12, 12, VISOR), rect(148, 58, 12, 12, VISOR)];
  else if (snoozing) eyes = [rect(80, 70, 30, 4, SLATE), rect(140, 70, 30, 4, SLATE)];
  else if (rest) eyes = [rect(78, 68, 34, 6, EYE + "99"), rect(138, 68, 34, 6, EYE + "99")];
  else if (sp.glyph === "pills") eyes = [rect(88, 52, 20, 34, EYE), rect(91, 49, 14, 3, EYE), rect(142, 52, 20, 34, EYE), rect(145, 49, 14, 3, EYE)];
  else if (sp.glyph === "prompt") eyes = [rect(74, 50, 10, 10, EYE), rect(84, 60, 10, 10, EYE), rect(94, 70, 10, 10, EYE), rect(84, 80, 10, 10, EYE),
    motion(rect(116, 80, 40, 10, EYE), "opacity", { from: 0.15, to: 1, period: 600, easing: "linear" })];
  else if (sp.glyph === "round") eyes = [rect(86, 54, 22, 28, EYE), rect(142, 54, 22, 28, EYE), rect(93, 61, 8, 8, VISOR), rect(149, 61, 8, 8, VISOR)];
  else if (sp.glyph === "arch") eyes = [rect(98, 52, 54, 7, "#FC413D"), rect(90, 59, 70, 7, "#F5A83A"), rect(84, 66, 14, 20, "#9BCB4E"), rect(152, 66, 14, 20, "#9BCB4E"), rect(84, 80, 14, 8, A), rect(152, 80, 14, 8, A)];
  else eyes = [rect(78, 58, 34, 16, EYE), rect(138, 58, 34, 16, EYE)];
  if (waving) eyes.push(motion(rect(58, 42, 134, 52, RED + "2a"), "opacity", { from: 0.2, to: 1, period: urgent ? 280 : 560, easing: "linear" }));

  // Arms: thin mechanical arms. Typing: they alternate. Alert: the right one waves up. Shipped: both raised.
  const arm = (x, y, h, up = false) => div().absolute().left(px(x)).top(px(y)).w(px(20)).h(px(h)).bg(SHELL)
    .child(div().absolute().left(0).top(px(up ? h - 4 : 0)).w(px(20)).h(px(4)).bg(A)).child(div().absolute().left(0).top(0).w(px(4)).h(px(h)).bg(A + "aa"))
    .child(div().absolute().left(px(16)).top(0).w(px(4)).h(px(h)).bg(A + "aa")).child(div().absolute().left(px(4)).top(px(up ? 4 : h - 10)).w(px(12)).h(px(6)).bg(A2));
  let leftArm = arm(46, 136, 46);
  let rightArm = arm(184, 136, 46);
  if (typing) {
    leftArm = motion(arm(46, 136, 46), "top", { from: px(136), to: px(126), period: fast(240), easing: "ease-in-out" });
    rightArm = motion(arm(184, 136, 46), "top", { from: px(126), to: px(136), period: fast(240), easing: "ease-in-out" });
  } else if (waving) {
    rightArm = motion(arm(226, 30, 104, true), "top", { from: px(22), to: px(40), period: urgent ? 260 : 480, easing: "ease-in-out" });
  } else if (cheer) {
    leftArm = motion(arm(4, 30, 104, true), "top", { from: px(22), to: px(40), period: 300, easing: "ease-in-out" });
    rightArm = motion(arm(226, 30, 104, true), "top", { from: px(40), to: px(22), period: 300, easing: "ease-in-out" });
  } else if (urging) {
    leftArm = motion(arm(46, 134, 46), "top", { from: px(134), to: px(126), period: 180, easing: "ease-in-out" });
    rightArm = motion(arm(184, 126, 46), "top", { from: px(126), to: px(134), period: 180, easing: "ease-in-out" });
  }

  // The holograms: in front (the terminal) or in the room on the left.
  let props = null;
  if (typing) {
    // A holo terminal floating in front of the torso: code streaming up, a lit keyboard edge, its light on the visor.
    const code = [A2, "#ffffff", A, A2, "#ffffff", A].map((c, i) => rect(46 + (i % 3) * 10, 156 + i * 7, 60 + ((i * 37) % 90), 3, c + "bb"));
    props = layer([
      motion(rect(58, 42, 134, 52, A + "22"), "opacity", { from: 0.2, to: 0.7, period: fast(900), easing: "ease-in-out" }),
      rect(30, 148, 190, 46, "#02101acc"), ...frame(30, 148, 190, 46, 3, A + "cc"),
      div().absolute().left(px(36)).top(px(152)).w(px(178)).h(px(38)).overflow_hidden()
        .child(motion(layer(code).left(px(-36)).top(px(-152)), "top", { from: px(-148), to: px(-160), period: fast(900), easing: "linear" })),
      rect(22, 196, 206, 5, A), rect(22, 201, 206, 3, A + "44"),
    ]);
  } else if (waving) {
    // A red alert hologram: a frame with a "!" blinking, two of them when it has waited long.
    const alert = (x) => [...frame(x, 4, 44, 84, 4, RED), rect(x + 16, 16, 12, 40, RED), rect(x + 16, 64, 12, 12, RED)];
    props = motion(layer(urgent ? [...alert(-104), ...alert(-54)] : alert(-80)), "opacity", { from: 0.25, to: 1, period: urgent ? 280 : 560, easing: "linear" });
  } else if (cheer) {
    // A green check hologram with sparks around it.
    const check = [rect(-96, 66, 14, 14, GREEN), rect(-84, 78, 14, 14, GREEN), rect(-72, 66, 14, 14, GREEN), rect(-60, 54, 14, 14, GREEN), rect(-48, 42, 14, 14, GREEN)];
    const sparks = [rect(-104, 28, 8, 8, CYAN), rect(-30, 92, 8, 8, CYAN), rect(-70, 16, 6, 6, "#a5f3fc")];
    props = layer([...frame(-110, 20, 92, 92, 4, GREEN + "88"), ...check, motion(layer(sparks), "opacity", { from: 0.1, to: 1, period: 420, easing: "ease-in-out" })]);
  } else if (rest) {
    if (urging) {
      // An amber warning sign shaking, with sound bars on both sides.
      const sign = [rect(-64, 96, 12, 10, AMBER), rect(-72, 106, 28, 12, AMBER), rect(-80, 118, 44, 12, AMBER), rect(-88, 130, 60, 12, AMBER), rect(-96, 142, 76, 14, AMBER),
        rect(-62, 112, 8, 18, VISOR), rect(-62, 134, 8, 6, VISOR)];
      const waves = [rect(-108, 112, 4, 30, AMBER), rect(-116, 104, 4, 46, AMBER + "88"), rect(-12, 112, 4, 30, AMBER), rect(-4, 104, 4, 46, AMBER + "88")];
      props = layer([
        motion(layer(sign), "left", { from: px(-3), to: px(3), period: 100, easing: "linear" }),
        motion(layer(waves), "opacity", { from: 0.2, to: 1, period: 200, easing: "linear" }),
      ]);
    } else {
      // A power cell on the floor: recharging on standby (cells lighting up one by one), nearly empty when powered down.
      const cells = [0, 1, 2, 3].map((i) => {
        const c = rect(-84, 170 - i * 16, 38, 12, snoozing ? (i === 0 ? SLATE : SLATE + "33") : A);
        return snoozing ? c : motion(c, "opacity", { from: 0.12, to: 1, period: 1300 + i * 350, easing: "ease-in-out" });
      });
      const kids = [...frame(-90, 112, 50, 76, 4, snoozing ? SLATE : A + "aa"), rect(-74, 104, 18, 8, snoozing ? SLATE : A + "aa"), ...cells];
      if (snoozing) {
        const z = (x, y, w, col) => [rect(x, y, w, Math.max(2, Math.round(w * 0.2)), col), rect(x + Math.round(w * 0.52), y + Math.round(w * 0.22), Math.max(2, Math.round(w * 0.24)), Math.max(2, Math.round(w * 0.24)), col),
          rect(x + Math.round(w * 0.24), y + Math.round(w * 0.48), Math.max(2, Math.round(w * 0.24)), Math.max(2, Math.round(w * 0.24)), col), rect(x, y + Math.round(w * 0.76), w, Math.max(2, Math.round(w * 0.2)), col)];
        kids.push(motion(layer([...z(-72, 70, 16, "#a5f3fc"), ...z(-50, 40, 22, CYAN), ...z(-24, 8, 28, "#67e8f9")]), "top", { from: px(0), to: px(-16), period: 1800, easing: "ease-out" }));
      }
      props = layer(kids);
    }
  }

  // The body group: everything but the hover pad. It bobs, or hops when shipped.
  let group = div().absolute().left(px(ROOM)).top(0).w(px(250)).h(px(207))
    // antenna with a blinking tip, the crest and the ear nodes
    .child(rect(122, -18, 6, 22, A + "aa"))
    .child(snoozing ? rect(117, -26, 16, 10, SLATE) : motion(rect(117, -26, 16, 10, A2), "opacity", { from: 0.3, to: 1, period: waving ? 300 : 1400, easing: "ease-in-out" }))
    .child(rect(92, 2, 66, 8, A2))
    .child(rect(28, 46, 14, 46, A)).child(rect(208, 46, 14, 46, A))
    .child(rect(32, 56, 6, 26, A2)).child(rect(212, 56, 6, 26, A2))
    .when(Boolean(sp.wings), (el) => el.children([[14, 30, 18, 10], [4, 20, 16, 10], [218, 30, 18, 10], [230, 20, 16, 10]].map(([x, y, w, h]) => rect(x, y, w, h, A))))
    // the helmet: dark armour in a frame of the program's colour, a visor with its glyph, a grille under it
    .child(rect(40, 8, 170, 120, SHELL)).children(frame(40, 8, 170, 120, 7, A))
    .child(rect(56, 38, 138, 58, VISOR)).children(frame(56, 38, 138, 58, 3, A + "88"))
    .children(eyes)
    .when(typing && !still, (el) => el.child(div().absolute().left(px(58)).top(px(40)).w(px(134)).h(px(54)).overflow_hidden()
      .child(motion(rect(0, 0, 10, 54, A + "55"), "left", { from: px(0), to: px(124), period: fast(1100), easing: "linear" }))))
    .children([0, 1, 2].map((i) => rect(100, 104 + i * 7, 50, 3, A + "77")))
    // neck and torso with its status core
    .child(rect(110, 128, 30, 6, A + "88"))
    .child(rect(74, 134, 102, 66, SHELL)).children(frame(74, 134, 102, 66, 5, A + "cc"))
    .child(snoozing || still ? rect(112, 152, 26, 26, core) : motion(rect(112, 152, 26, 26, core), "opacity", { from: 0.35, to: 1, period: typing ? fast(700) : waving ? 400 : 1600, easing: "ease-in-out" }))
    .children(frame(106, 146, 38, 38, 3, core.slice(0, 7) + "88"))
    .when(sp.arms !== false, (el) => el.child(leftArm).child(rightArm))
    .when(Boolean(props), (el) => el.child(props));
  group = cheer
    ? motion(group, "top", { from: 0, to: px(-18), period: 300, easing: "ease-in-out" })
    : urging
      ? motion(group, "top", { from: 0, to: px(3), period: 160, easing: "linear" })
      : snoozing
        ? motion(group, "top", { from: 0, to: px(6), period: 1800, easing: "ease-in-out" })
        : motion(group, "top", { from: 0, to: px(typing ? 3 : 7), ...(typing ? { period: fast(480), easing: "ease-in-out" } : BOB) });

  // The hover pad under the unit: a lit line with a soft glow, pulsing gently (dark when powered down).
  const padC = snoozing ? SLATE : A;
  const pad = [rect(ROOM + 70, 214, 110, 5, padC), rect(ROOM + 56, 219, 138, 8, padC + "33"), rect(ROOM + 84, 227, 82, 4, padC + "18")];
  const base = snoozing || still ? layer(pad) : motion(layer(pad), "opacity", { from: 0.45, to: 1, period: 1400, easing: "ease-in-out" });
  const whole = div().absolute().left(0).top(0).w(px(WIDTH)).h(px(HEIGHT)).child(base).child(group);

  return div().relative().flex_none().w(px(WIDTH)).h(px(HEIGHT)).child(whole);
}
