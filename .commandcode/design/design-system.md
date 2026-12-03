# Hugin design system (loader surface)

Tokens are the CSS custom properties already wired in `Hugin.html`; components read them, not literals.

## Color roles

| Token | Value | Role |
|---|---|---|
| `--hud` | state color on `#od-bootscreen` (`#ff3b5c` loading, `#ffb020` warn, `#3dff9a` ok) | progress arc, active row, badge, Om ring |
| `--hud-rgb` | `255,59,92` / `255,176,32` / `61,255,154` | alpha glows, rails, grid tint |
| `--cy` | `#22d3ee` | brand/system text in the loader (`HUGIN // OSINT CORE`, clock) |
| `--cy-rgb` | `34,211,238` | panel grid lines, background horizon glow |
| surface | `#02050b → #040a14 → #010308` | boot background gradient |
| panel | `rgba(7,16,30,.975) → rgba(2,6,13,.99)` | loader panel |
| pass | `#3dff9a` | done rows, check icons |
| text | `#fff` / `rgba(232,238,249,.62)` | primary value / muted label |

State is never color-only: done rows carry a check glyph, the active row carries a spinner/target glyph and a brighter border, pending rows are dimmed.

## Type

| Role | Size | Tracking |
|---|---|---|
| percentage | `clamp(54px,7vw,92px)` / mobile `clamp(40px,17vw,62px)` | `-3px` |
| core label | 9px | 4.4px |
| core sub | 8px | 2.6px |
| phase name | 10.5px | 1.8px |
| phase detail | 9px | .3px |
| footer | 9px | 1.8px |

Mono for values and data, system sans for nothing in the loader. Light-on-dark gets extra tracking and weight.

## Spacing / geometry

Stage gap 36px, panel padding `18px 26px 16px`, rows gap 10px and padding `10px 12px`, radius 2px on the panel and rows (HUD corners), circle controls only for Om. Corner brackets 18px, telemetry rails inset 8px.

## Motion

Radar sweep 7.4s linear, orbit 13s/22s counter-rotating, tick ring 34s, badge shimmer 2.8s, rail scan 3.6s, percentage glow 2.6s. Entrance uses the existing `odbs-pop`; exits run shorter. All loader animation is disabled under `prefers-reduced-motion`.

## Rules

- One hero per surface: the progress ring. Decorative arcs must never overlay the real progress stroke.
- Values shown once per zone: percentage in the ring, progress in the footer bar.
- No external assets; gradients and glyphs are inline CSS/SVG so the loader renders offline.
- Row labels wrap on mobile; detail text hides below 820px.
