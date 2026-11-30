---
name: KafkaLens
description: A local Kafka browser that reads like a market listing; every count has a direction.
colors:
  paper: "#f7f7f5"
  sheet: "#ffffff"
  sheet-sunk: "#f2f2ef"
  hover: "#ececE8"
  rule: "#e4e4e0"
  rule-faint: "#efefeb"
  rule-strong: "#d1d1cb"
  ink: "#111315"
  ink-raised: "#2c2f34"
  text-secondary: "#4f535a"
  text-tertiary: "#686c73"
  healthy-green: "#1a7f4b"
  behind-red: "#c9302c"
  caution-amber: "#9a5b00"
  info-blue: "#2453a6"
  sidebar-ink: "#111315"
  sidebar-text: "#e4e4e0"
  sidebar-text-dim: "#a2a5aa"
  sidebar-hover: "#24272b"
  sidebar-rule: "#2c2f34"
  sidebar-menu: "#1d1f22"
  dark-paper: "#171614"
  dark-sheet: "#1e1d1a"
  dark-sheet-sunk: "#262421"
  dark-rule: "#33312d"
  dark-ink: "#ecebe7"
  dark-text-secondary: "#b3b2ad"
  dark-healthy-green: "#4cb87a"
  dark-behind-red: "#ef5b4f"
  dark-caution-amber: "#e0a42b"
  dark-sidebar-ink: "#0f0e0d"
  dark-sidebar-menu: "#1a1917"
typography:
  headline:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 600
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    letterSpacing: "-0.01em"
  figure:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    letterSpacing: "-0.02em"
    fontFeature: "'tnum'"
  body:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "'cv11', 'ss01'"
  table:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    fontFeature: "'tnum'"
  label:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
  identifier:
    fontFamily: "JetBrains Mono Variable, ui-monospace, Menlo, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 500
  code:
    fontFamily: "JetBrains Mono Variable, ui-monospace, Menlo, Consolas, monospace"
    fontSize: "12.5px"
    lineHeight: 1.6
rounded:
  sm: "3px"
  md: "4px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  page-y: "22px"
  page-x: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.md}"
    height: "32px"
    padding: "0 13px"
  button-primary-hover:
    backgroundColor: "{colors.ink-raised}"
  button-default:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "32px"
    padding: "0 13px"
  button-default-hover:
    backgroundColor: "{colors.hover}"
  button-danger:
    textColor: "{colors.behind-red}"
    rounded: "{rounded.md}"
    height: "32px"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "32px"
    padding: "0 10px"
  sheet:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.md}"
  table-header:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.label}"
    padding: "9px 14px"
  table-cell:
    typography: "{typography.table}"
    padding: "8px 14px"
  badge-healthy:
    textColor: "{colors.healthy-green}"
    rounded: "{rounded.sm}"
    height: "20px"
    padding: "0 7px"
  badge-behind:
    textColor: "{colors.behind-red}"
    rounded: "{rounded.sm}"
    height: "20px"
    padding: "0 7px"
  nav-item:
    backgroundColor: "{colors.sidebar-ink}"
    textColor: "{colors.sidebar-text-dim}"
    rounded: "{rounded.md}"
    padding: "7px 10px"
  nav-item-active:
    backgroundColor: "{colors.sidebar-hover}"
    textColor: "{colors.sheet}"
---

# Design System: KafkaLens

## Overview

**Creative North Star: "Market Tables"**

KafkaLens reads like a market listing printed on paper. Every count on a list page carries its direction: the number, its change since the previous read, its recent trend. The ground is near-white paper; content sits on white sheets edged by hairline rules, never on floating cards. Ink, the same colour as the text, draws primary actions, focus, selection and the sidebar; there is no brand hue competing with the data.

Colour is semantic and scarce. Green means healthy or catching up; red means behind or broken. Neither ever means "up" or "down": a message count that grows is neutral grey, lag that grows is red. Density is high and calm: 13px tables, tabular numerals, sentence-case headers, identifiers in JetBrains Mono that wrap at their own separators.

The dark theme keeps the same grammar on warm ink (brown-black #171614), not navy. The system refuses the category's dark navy dashboard of rounded cards, teal accent and uppercase micro-labels.

**Key Characteristics:**
- Paper ground, white sheets, 1px rules; radius 4px at most.
- Ink is the accent: primary buttons, focus rings, active tab, sidebar.
- Change and trend columns, sampled honestly in the browser and labelled as such.
- Green = healthy / catching up, red = behind / broken, grey = neither.
- Tabular numerals everywhere; identifiers in mono with soft breaks.
- Light by default; warm-ink dark theme with identical structure.

## Colors

A near-monochrome paper-and-ink palette where the only hues are status meanings.

### Primary
- **Ink** (`ink`): text, primary button fill, focus outline, active-tab underline, checkbox and date accent. In dark mode ink inverts to **Dark Ink** (`dark-ink`), and primary buttons become light with near-black text.
- **Raised Ink** (`ink-raised`): primary button hover.

### Neutral
- **Paper** (`paper`): page ground behind everything.
- **Sheet** (`sheet`): tables, figure strips, dialogs, inputs, sticky table headers.
- **Sunk Sheet** (`sheet-sunk`): row hover, segmented-control track, badge default fill, bar tracks.
- **Hover Grey** (`hover`): button hover.
- **Rule** / **Faint Rule** / **Strong Rule** (`rule`, `rule-faint`, `rule-strong`): sheet edges and head rules / row separators / control borders, pale flat sparklines.
- **Secondary Text** (`text-secondary`) and **Tertiary Text** (`text-tertiary`): column headers, sub-lines, labels; hints, placeholders, flat change values.
- **Sidebar Ink** (`sidebar-ink`, dark: `dark-sidebar-ink`) with **Sidebar Text**, **Sidebar Dim**, **Sidebar Hover**, **Sidebar Rule**: the shell column, ink in both themes. **Sidebar Menu** (`sidebar-menu`, dark `dark-sidebar-menu`) is the slightly raised fill of the cluster switcher's dropdown.
- Dark theme: **Dark Paper**, **Dark Sheet**, **Dark Sunk Sheet**, **Dark Rule**, **Dark Secondary Text**, all warm (red-leaning) blacks and greys.

### Status
- **Healthy Green** (`healthy-green`, dark `dark-healthy-green`): Stable groups, healthy dot, lag shrinking, MCP on.
- **Behind Red** (`behind-red`, dark `dark-behind-red`): lag growing, under-replicated, errors, unhealthy figure, danger buttons, the faint row tint on unhealthy rows (7% alpha light, 12% dark). Solid red buttons take near-black text in dark mode because white on #ef5b4f is under 3:1.
- **Caution Amber** (`caution-amber`, dark `dark-caution-amber`): hot lag values, read-only banner, warnings. Not a direction colour.
- **Info Blue** (`info-blue`): info badges and text selection tint only.

Soft fills are the status colour at 7 to 12% alpha; status badges drop their border.

### Named Rules
**The Ink Accent Rule.** There is no brand hue. Anything that would be "accent coloured" is drawn in ink.

**The Meaning Not Direction Rule.** Green is healthy or catching up, red is behind or broken. A rising number is never green for rising; a falling number is never red for falling. Message-count change stays grey.

**The Cluster Dot Rule.** A cluster's own colour lives only as a 9px dot (switcher, menu, cluster list). It never tints the shell, buttons or headers.

## Typography

**Body Font:** Inter Variable (with ui-sans-serif, system-ui)
**Mono Font:** JetBrains Mono Variable (with ui-monospace, Menlo, Consolas)

**Character:** Inter carries every word at one weight family with `cv11`/`ss01`; JetBrains Mono marks anything a developer would copy: topic and group names, offsets, keys, payloads, brokers.

### Hierarchy
- **Headline** (600, 21px, -0.01em): page h1; detail-page titles 20px and break anywhere.
- **Title** (600, 16px): dialog and section h2.
- **Figure** (600, 20px, -0.02em, tabular): values in the ruled figures strip.
- **Body** (400, 14px, 1.5): running text and sub-lines.
- **Table** (400, 13px, tabular): table cells; numbers right-aligned.
- **Label** (500, 12 to 12.5px, sentence case): column headers, field labels, stat labels, sample notes.
- **Identifier** (mono 500, 12px): name cells; **Code** (mono 12.5px, 1.6) for payloads and textareas.

### Named Rules
**The Sentence Case Rule.** Headers, labels, tabs and buttons are sentence case. No uppercase, no letter-spaced micro-labels.

**The Tabular Rule.** Every number is set in tabular numerals and right-aligned in tables.

**The Soft Break Rule.** Identifiers are split at `.`, `-`, `_` with `<wbr>` so long names wrap at their separators, never mid-word, and never truncate in the name column.

## Layout

A fixed 228px ink sidebar (brand, cluster switcher, nav with counts, jump-to, MCP switch, theme toggle) beside a scrolling main column. Pages pad 22px top, 32px sides, 48px bottom, cap at 1480px and stack on a 16px gap: page head (h1 plus one figures line, actions right), filter bar, then one white sheet holding the table. The topic page fills the window and its sheet's table scrolls inside.

Figures are a single ruled band (grid with 1px gaps over the rule colour), not a row of stat cards. Numeric, change and trend columns are shrink-wrapped (width 1%, no wrap) so the name column takes the remaining width. At 1240px and below, secondary columns hide (Replicas on topics, Coordinator on groups) and the trend line shrinks (52px on topics, 56px on groups) rather than disappearing. Under 860px the sidebar becomes a top row.

## Elevation & Depth

Flat by default. Depth comes from paper versus sheet and from rules. The only shadow is one overlay shadow for things that float above the page: dialogs, toasts and the cluster menu. Dialog backdrop is ink at 42%.

### Shadow Vocabulary
- **Overlay** (`0 16px 40px -16px rgb(17 19 21 / 0.28), 0 1px 3px rgb(17 19 21 / 0.08)`; dark uses black at 0.7 / 0.4): dialogs, toasts, cluster menu only.

### Named Rules
**The Sheets Not Cards Rule.** Content sits in edged sheets that touch the page grid; nothing at rest has a shadow.

## Shapes

Small, nearly square corners: 4px on sheets, buttons, inputs, nav items and segmented controls; 3px on badges, alerts, kbd and inner segments. Status and cluster dots and the MCP switch are the only round forms. Borders are 1px hairlines throughout; the active tab is a 2px ink underline.

### Named Rules
**The 4px Cap Rule.** No surface or control is rounder than 4px.

## Components

### Buttons
- **Shape:** 4px corners, 32px tall (28px small), 13px Inter 500.
- **Default:** white sheet with strong-rule border; hover fills Hover Grey; presses down 1px.
- **Primary:** ink fill, white text, 600; hover Raised Ink. One per page head ("Create topic").
- **Danger:** red text on transparent with a red-tinted border; solid variant for confirmation.
- **Ghost:** borderless secondary-text, used for icon actions and row actions that appear on row hover.

### Badges
- 20px, 3px corners, 11.5px. Default is sunk sheet with a rule border; status badges (healthy, behind, caution, info) are soft fill, no border, optionally with an 8px dot.

### Sheets / Tables
- White sheet, 1px rule edge, 4px corners, no shadow. Sticky white header row in sentence-case 12px secondary text; 8px by 14px cells with faint row rules; row hover sunk sheet; selected row ink at 6%. Unhealthy rows take the faint red tint across every cell. There is no health column: a healthy row shows nothing, and an errored or under-replicated topic gets a small red badge (18px, 10.5px text) right after its name ("Error", "2 under-replicated").

### Inputs / Fields
- 32px, 4px corners, strong-rule border, white. Hover darkens border to tertiary text; focus is an ink border plus 1px ink ring, no glow. Labels 12.5px 500 secondary text above.

### Navigation
- Ink sidebar in both themes. Items 13.5px 500 in dim sidebar text, 4px corners; hover and active fill Sidebar Hover, active goes white 600. Counts right-aligned, tabular, dim. Tabs in the main column are 40px tall with a 2px ink underline on the active tab and a tertiary count.

### Change and Trend Columns (signature)
The Market Tables move. List pages (topics, consumer groups) re-read their counts every 30 s (5 s with auto-refresh) and keep up to ten minutes of samples in the browser; the backend keeps no history. Columns: **Change** since the previous read, **Msgs / min** net over the window (topics), **Trend** as a 96 by 20px ink polyline (1.4px stroke). An unchanged series draws pale in Strong Rule and sits low; a series with fewer than two points shows "collecting…". The trend turns red only for a bad state (lag growing, unhealthy topic), and a red line stays red even when the series is flat, so a stuck unhealthy topic never reads as idle. A one-line sample note under the filter bar states the sampling honestly ("read every 30 s since this page opened"). The group page continues the same lag change and sparkline using the same sample key.

## Do's and Don'ts

### Do:
- **Do** draw primary actions, focus and selection in ink (#111315 light, #ecebe7 dark).
- **Do** use green only for healthy or catching up and red only for behind or broken.
- **Do** label any sampled change or trend with how and since when it was sampled.
- **Do** set identifiers in JetBrains Mono with `<wbr>` breaks at `.`, `-`, `_`.
- **Do** keep every radius at 4px or less and every edge a 1px rule.
- **Do** keep the sidebar ink in both themes and the dark theme on warm blacks.

### Don't:
- **Don't** use green and red for up and down; a growing message count is grey.
- **Don't** invent history: no trend before two real samples.
- **Don't** float content on shadowed cards; shadows are for overlays only.
- **Don't** use uppercase or letter-spaced labels, or a teal or navy brand accent.
- **Don't** spread a cluster's colour beyond its dot.
