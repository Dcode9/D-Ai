# Design System: D’Ai (D’Verse AI Workspace)

## 1. Visual Theme & Atmosphere
D’Ai is a calm, focused, editorial-technical AI workspace built for sustained reading, writing, vision analysis, media creation, and live code prototyping. The atmosphere is dark warm-stone studio — tactile and high-contrast without harsh pure black, glowing neons, or decorative chrome.

- **Density:** Daily App Balanced (5/10) — generous reading measure (~65ch) for prose and structured compactness for toolbars, code blocks, and drawers.
- **Hierarchy:** Achieved through calibrated neutral surface elevation, crisp 1px structural hairlines, typography weight/scale, and a single restrained accent.
- **Elevation:** Flat surfaces with 1px structural hairlines (`--border-subtle` / `--border-default`). Layered shadows are reserved strictly for floating overlays and drawers.

## 2. Color Palette & Roles
One calibrated warm-neutral ramp, one restrained ochre accent (saturation ~52%), and minimal semantic status roles. Pure `#000000`, pure `#FFFFFF`, and purple-blue AI gradients are strictly excluded.

### Neutral Surfaces
- **Warm Obsidian Canvas** (`#121211`, `--bg-canvas`) — Primary application canvas and reading ground.
- **Elevated Stone** (`#191817`, `--bg-surface`) — Composer shell, sidebar drawer, modals, code blocks, and structured cards.
- **Raised Slate Stone** (`#22211F`, `--bg-surface-2`) — User message surface, hover fills, secondary buttons, and segmented track backgrounds.
- **Active Stone** (`#2C2A27`, `--bg-surface-3`) — Active list items, selected tabs, and pressed neutral controls.

### Typography & Ink
- **Warm Alabaster** (`#EAE6DF`, `--text-primary`) — Primary prose, headings, and control labels (~14.8:1 contrast on canvas).
- **Warm Stone Gray** (`#A6A095`, `--text-secondary`) — Secondary descriptions, metadata, and inactive controls (~6.8:1 contrast on canvas).
- **Muted Stone** (`#857F75`, `--text-muted`) — Timestamps, hints, line numbers, and placeholders (~4.6:1 contrast on canvas).

### Borders & Structural Lines
- **Whisper Hairline** (`rgba(234, 230, 223, 0.08)`, `--border-subtle`) — Dividers, header bar edge, table cell rules.
- **Control Hairline** (`rgba(234, 230, 223, 0.15)`, `--border-default`) — Buttons, inputs, cards, and code containers.
- **Focused Hairline** (`rgba(234, 230, 223, 0.28)`, `--border-strong`) — Hovered/active structural boundaries.

### Single Restrained Accent
- **Burnished Ochre** (`#C89B54`, `--accent`) — Primary send/CTA fill, active indicators, links, and keyboard `:focus-visible` ring.
- **Warm Ochre Hover** (`#D6AD69`, `--accent-hover`) — Hover state for filled primary controls and links.
- **Ochre Ink** (`#121211`, `--accent-ink`) — Text and icons rendered on `--accent` backgrounds (~7.8:1 contrast).
- **Ochre Tint** (`rgba(200, 155, 84, 0.12)`, `--accent-soft`) — Subtle active pills, selected tab fills, and callout tint.
- **Ochre Hairline** (`rgba(200, 155, 84, 0.36)`, `--accent-border`) — Focused composer outline and active chip borders.

### Semantic Status (Distinct >15° OKLCH Hue from Accent)
- **Muted Terracotta Red** (`#D96B6B`, `--status-danger`) — Destructive actions (delete chat, clear memory, sign out) and error states.
- **Sage Green** (`#63B387`, `--status-success`) — Copy confirmation, positive comparison items, and active sandbox state.
- **Slate Steel** (`#74A9C7`, `--status-info`) — Web search source links and informational callouts.

## 3. Typography Rules
Distinctive sans + mono pairing tailored for a software and AI workspace. `Inter`, `Roboto`, `JetBrains Mono`, and decorative serifs in app chrome are excluded.

- **Display & UI Sans:** `Geist` (weights 400, 500, 600) — Track-tight (`-0.02em`) on headings, `text-wrap: balance` on display heads, sentence case on all labels, tabs, and buttons (no tracked all-caps eyebrows).
- **Body Prose:** `Geist` (weight 400, `1rem` / `16px`, unitless line-height `1.65`, `text-wrap: pretty`, max measure ~65ch).
- **Monospace:** `Geist Mono` (weights 400, 500) — Strictly for code blocks, inline code, language tags, editor line numbers, and changing numeric counters (`font-variant-numeric: tabular-nums`).
- **Mobile Input Floor:** All text inputs and textareas stay at `16px` (`1rem`) to prevent iOS Safari auto-zoom.

## 4. Component Stylings
- **Buttons:** Flat fills with 1px structural borders and zero outer neon glows. Primary action uses `--accent` fill with `--accent-ink` text; secondary actions stay neutral (`--bg-surface-2`). Pressed state scales to `0.96` (`:not(:disabled):active`) over `150ms`. All interactive controls meet a `44px × 44px` minimum touch target.
- **Composer:** Single grounded stone surface (`--bg-surface`) with `20px` outer radius, integrated mode switcher (`Auto`, `Chat`, `Code`, `Image`), image attachment preview, and `44px` attach/send/stop controls.
- **Messages:** User prompts sit in a contained right-aligned surface (`--bg-surface-2`); assistant replies flow directly on the canvas with clear vertical rhythm, scannable prose, and a quiet action bar (Copy, Feedback, Regenerate, Share, Branch).
- **Code Blocks & Studio:** Crisp `#161514` code surface with a flat utility header (language in mono, Copy with icon cross-fade, and Open in Studio). No faux OS/browser traffic-light dots or hand-drawn window chrome.
- **Loading & Empty States:** Dimension-matched skeletal shimmer bars for streaming/loading/image generation; composed empty states with a clear headline, brief context, and a 2×2 starter grid with vector icons (never emoji).

## 5. Layout Principles
- **Viewport Safety:** `overflow-x: clip` on `html` and `body`, `height: 100dvh` (never `100vh` or `100vw`), and full `env(safe-area-inset-*)` support with `viewport-fit=cover`.
- **Containment:** Centered `780px` reading column; at `1920px` gutters expand while reading measure remains comfortable.
- **Responsive Collapse (320px–1920px):** Multi-column grids (prompt starters, Code Studio split panes, comparison cards) collapse cleanly to single column below `640px`/`768px`. All flex/grid children carry `min-width: 0` and `minmax(0, 1fr)`.
- **Scroll Containment:** Drawers, modals, and the main message scroller set `overscroll-behavior: contain`.

## 6. Motion & Interaction
- **Hardware-Accelerated Only:** Animate strictly `transform` and `opacity` (plus explicit `color`, `background-color`, `border-color` on state changes). `transition: all` and layout-property animations (`width`, `height`, `top`, `left`) are strictly prohibited.
- **Timing & Easing:** `150ms ease-out` for buttons/tooltips/exits, `240ms cubic-bezier(0.2, 0, 0, 1)` for drawers and panels.
- **Reduced Motion:** Global `@media (prefers-reduced-motion: reduce)` disables all movement, pulse, and shimmer animations while keeping content immediately visible.
- **Keyboard & Focus:** Skip-to-content link first in tab order; instant `2px solid var(--accent)` `:focus-visible` ring on every interactive control; Escape closes all drawers and modals.

## 7. Anti-Patterns (Banned)
- No purple-to-blue AI gradients, morphing neon aura blobs, or chromatic glow shadows.
- No pure black (`#000000`) or pure white (`#FFFFFF`) surfaces.
- No `Inter`, `Roboto`, `JetBrains Mono`, or decorative serif body text in the workspace UI.
- No emoji used as UI icons (strictly 1.75px stroke inline SVGs with `currentColor`).
- No tracked uppercase eyebrows or all-caps micro-labels.
- No faux macOS/browser window chrome dots or nested card-inside-card frames.
- No `transition: all`, no `overflow: hidden` on `html`/`body`, no `user-scalable=no` in viewport meta.
- No invented metrics, fake testimonials, or placeholder stats.
