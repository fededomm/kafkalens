# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

The UI is an Angular app served by the Go binary in the browser, wrapped by Wails for the desktop build (Linux, Windows, macOS), and shipped as a Docker image. One web design language everywhere; the desktop build is a native wrapper, not a native design language.

## Users

Backend developers working locally. They open KafkaLens during day-to-day development to see what is happening in a local or development Kafka cluster: whether a topic exists and what it holds, what a service just produced, whether a consumer is keeping up, and to push test messages. Sessions are short and frequent, often alongside an editor and a terminal.

## Product Purpose

A fast, single-binary Apache Kafka GUI (Go backend on franz-go, Angular UI embedded in the binary). It lets a developer inspect and operate clusters, topics, messages and consumer groups without installing a server or a JVM. Success: the developer gets the answer (the message, the lag, the config) in seconds and goes back to their code.

## Positioning

Two things the design should make felt:

- **Speed.** Quick to open and quick to move through: keyboard navigation, Ctrl+K command palette, live tail over SSE, server-side filtering.
- **MCP / AI.** KafkaLens is also an MCP server: AI clients (Claude Code, Claude Desktop, editors) read clusters, topics, messages and consumer lag through read-only tools and three prompts (`cluster_health`, `inspect_topic`, `diagnose_lag`). This is a distinguishing feature, not a footnote.

Single-binary, zero-setup distribution is a fact of the product but not the emphasis the user chose.

## Operating Context

- Runs on loopback only (`127.0.0.1:8088` browser mode, `:8093` Docker, desktop window); the API has no authentication by design.
- Used next to an editor, a terminal and often an AI coding client connected over MCP.
- Clusters are typically local or development ones (the repo ships a 3-broker `docker-compose.yml`).

## Capabilities and Constraints

- **Clusters:** multiple connections, PLAINTEXT/TLS/mTLS, SASL PLAIN/SCRAM, connection test, color tag per cluster, read-only mode (a guard against mistakes, not access control).
- **Overview:** brokers, controller, partition leadership, under-replicated/offline partitions, broker configs.
- **Topics:** regex search, sort, message counts, health, favorites pinned on top, folders, bulk delete of messages, create, delete with typed confirmation.
- **Messages:** browse newest/oldest/from offset/from time, per partition, server-side filter on key/value/headers, JSON pretty-print and highlighting, headers, copy, export JSON, live tail, re-send.
- **Produce:** key or null key, JSON validation/format, headers, target partition, N copies, per-message templates (`{{uuid}}`, `{{i}}`, `{{seq ...}}`).
- **Topic admin:** partitions (leader/replicas/ISR/offsets), add partitions, edit/reset configs, consumers with lag.
- **Consumer groups:** state, members, lag per topic/partition, auto-refresh, reset offsets, delete.
- **MCP server:** on by default, toggled from the sidebar, which also copies endpoint, token and the `claude mcp add` command.
- Light and dark themes; light is the default (since the Market Tables restyle).
- **UI language: English only.** No i18n planned.
- The topic page fits the window (lists scroll inside their cards) above 1100 px; below that it stacks and the page scrolls.

## Brand Commitments

- Name: KafkaLens.
- Voice in docs and changelog: plain, factual, precise English; explains behavior and limits honestly (e.g. read-only "is a guard against mistakes, not access control").

## Evidence on Hand

- README, CHANGELOG (versions up to 0.7.3), `docs/ARCHITECTURE.md`, `docs/diagrams/`.
- No testimonials, user counts, benchmarks or press exist; do not invent them.

## Product Principles

1. **Answer in seconds.** Every screen is judged by how fast a developer gets the fact they came for.
2. **Keyboard first, mouse welcome.** Speed comes from the palette, shortcuts and list navigation; nothing important should require hunting with the pointer.
3. **Honest about limits.** State what a feature does and does not do (read-only, MCP read-only tools, loopback only) in plain words.
4. **AI is a first-class client.** What a human sees, an MCP client can read; the UI makes the MCP connection easy to find and set up.
5. **Stay out of the way.** A development tool used beside other tools: dense, calm, no ceremony.
