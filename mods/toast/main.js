// Pixel HQ Toast Notification
// Restyled notifications with 3D notched pixel frame, monospace typography, square indicators, and pixel buttons.

import { View, div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { props, closeOverlay, run, theme } from "herdr";

// Pixel HQ's dark greys follow the theme (themes/pixel-hq.json, themes/pixel-hq-black.json):
// each Catppuccin shade maps to a theme colour, and keeps its alpha.
const HQ_SHADE = { "#11111b": "canvas", "#0f111a": "canvas", "#181825": "chrome", "#1e1e2e": "background", "#262637": "surface", "#313244": "raised", "#45475a": "ansi0", "#585b70": "ansi8" };
const hqShade = (hex) => { const c = theme()?.[HQ_SHADE[hex.slice(0, 7)]]; return typeof c === "string" && c.startsWith("#") ? c.slice(0, 7) + hex.slice(7) : hex; };

const MONO = "JetBrains Mono, Menlo, monospace";

const notch = (c, [l, r, t, b]) => [div().absolute().left(l).right(r).top(t).bottom(b).bg(c)];
const box = (frame, fill, _shadow) => [
  div().absolute().left(0).right(2).top(0).bottom(2).bg(fill).border_1().border_color(frame),
];

const LEVEL_CONFIG = {
  error: { badge: "ERR", color: "#ff4d6d", bg: "#ff4d6d22", border: "#ff4d6d66" },
  warning: { badge: "WARN", color: "#fbbf24", bg: "#fbbf2422", border: "#fbbf2466" },
  success: { badge: "OK", color: "#34d399", bg: "#34d39922", border: "#34d39966" },
  info: { badge: "INFO", color: "#22d3ee", bg: "#22d3ee22", border: "#22d3ee66" },
};

export default class Toast extends View {
  render(cx) {
    const t = theme();
    const p = props() ?? {};
    const lvl = LEVEL_CONFIG[p.level] ?? LEVEL_CONFIG.info;
    const login = /^([a-z0-9][a-z0-9_.-]{0,31}) needs login; run hc machine login \1$/.exec(p.body ?? "");
    const command = login ? `hc machine login ${login[1]}` : null;

    return h_flex()
      .id("toast")
      .size_full()
      .relative()
      .children(box(hqShade("#45475a"), hqShade("#181825"), hqShade("#11111b")))
      .cursor_pointer()
      .hover((s) => s.opacity(0.96))
      .on_click(() => {
        if (p.action?.name) run(p.action.name, p.action.args ?? {});
        closeOverlay(p.overlay);
      })
      .child(
        h_flex()
          .relative()
          .size_full()
          .px(12)
          .py(8)
          .gap(10)
          .items_center()
          .child(
            p.icon
              ? image(p.icon).w(18).h(18).flex_none()
              : h_flex()
                  .gap(5)
                  .items_center()
                  .flex_none()
                  .child(div().size(6).bg(lvl.color))
                  .child(
                    div()
                      .px(4)
                      .py(1)
                      .bg(lvl.bg)
                      .border_1()
                      .border_color(lvl.border)
                      .font_family(MONO)
                      .font_bold()
                      .text_size(8.5)
                      .text_color(lvl.color)
                      .child(lvl.badge),
                  ),
          )
          .child(
            v_flex()
              .flex_1()
              .min_w(0)
              .overflow_hidden()
              .gap(1)
              .child(
                div()
                  .truncate()
                  .font_bold()
                  .font_family(MONO)
                  .text_size(11.5)
                  .text_color(lvl.color)
                  .child(login ? `${login[1]} NEEDS LOGIN` : p.title ?? ""),
              )
              .when(!login && Boolean(p.body), (el) =>
                el.child(
                  div()
                    .truncate()
                    .font_family(MONO)
                    .text_size(10)
                    .text_color("#94a3b8")
                    .child(p.body ?? ""),
                ),
              )
              .when(Boolean(login), (el) =>
                el.child(
                  h_flex()
                    .gap(8)
                    .items_center()
                    .child(
                      div()
                        .flex_1()
                        .min_w(0)
                        .truncate()
                        .tooltip(command)
                        .font_family(MONO)
                        .text_size(10)
                        .text_color("#94a3b8")
                        .child(command),
                    )
                    .child(
                      h_flex()
                        .id("toast-login-copy")
                        .relative()
                        .h(22)
                        .px(6)
                        .items_center()
                        .children(box(hqShade("#45475a"), hqShade("#313244"), hqShade("#11111b")))
                        .cursor_pointer()
                        .hover((s) => s.text_color("#ffffff"))
                        .on_click((_e, cx) => {
                          cx.stop_propagation();
                          cx.write_to_clipboard(command);
                          this.copied = true;
                          cx.notify();
                        })
                        .child(
                          div()
                            .font_family(MONO)
                            .font_bold()
                            .text_size(9)
                            .text_color(this.copied ? "#34d399" : "#22d3ee")
                            .child(this.copied ? "COPIED" : "COPY"),
                        ),
                    ),
                ),
              ),
          ),
      );
  }
}
