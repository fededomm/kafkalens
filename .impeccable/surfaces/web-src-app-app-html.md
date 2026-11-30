---
version: 1
slug: "web-src-app-app-html"
primary_target: "web/src/app/app.html"
related_targets: ["web/src/styles.css","web/src/app/pages"]
---

# KafkaLens app UI

Scope: the whole application shell and its screens (clusters, overview, topics, topic page with messages/partitions/configuration/consumers, consumer groups, group page, dialogs). Visitor mode: Operate.

Audience and job: backend developers working locally who open KafkaLens between edits to check what a topic holds, what a service produced, and whether consumers keep up (PRODUCT.md). Constraints: Inter + JetBrains Mono stay; the per-cluster colour stays; English only; topic page fits the window above 1100 px.

Chosen direction: Market Tables (familiar hand, chosen by the user after five rounds; they liked the light, numbers-first feel).

## Direction contract

THESIS: Every count has a direction. Lists read like a market listing: the number, its change since the last refresh, its recent trend. Refuses the category's dark navy dashboard of rounded cards, teal accent and uppercase micro-labels.

OWN-WORLD: Near-white paper ground #f7f7f5, white sheets edged by 1px rules (no floating cards, radius 4px max), ink #111315 for text, primary buttons and the sidebar, mid-grey #5b5f66 secondary text. Green #1a7f4b means healthy or catching up, red #c9302c means behind or broken, never up/down. Tabular numerals everywhere; identifiers in JetBrains Mono. Sentence-case headers. Dark theme keeps the same grammar on warm ink, not navy.

STORY: A developer opens Topics or Consumer groups and sees at once which numbers moved, which way, and whether that is good, then drills into a topic or group where the same change and trend columns continue.

FIRST VIEWPORT: Ink sidebar 228px (brand, cluster switcher with colour dot, nav with counts, jump, MCP). Main: h1 + one figures line (topics, partitions, messages, under-replicated), Refresh and ink "Create topic" right; filter bar; one white sheet with the topics table: name (mono), partitions, replicas, messages, change, msgs/min, trend sparkline, health. Rows unhealthy get a faint red tint.

FORM: grounded candidate "Market Tables" from the familiar register (round 5 of re-rolls, user pick, kind grounded). seed:ca5276772898185c

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Signature move: change and trend columns, honest: sampled client-side since the page was opened (labelled as such), never an invented history. Lag growth is red, lag shrinking is green.

Open decisions: none.
