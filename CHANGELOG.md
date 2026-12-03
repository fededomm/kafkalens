# Changelog

All notable changes to KafkaLens are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [0.8.1] - 2026-12-03

### Fixed

- **The cluster menu in the sidebar is readable again.** Since the sidebar got narrower in 0.8.0, the cluster name and the first broker shared one line: names were cut after a few characters and broker addresses with a `-` wrapped, giving rows of different heights. The broker now sits under the name, and both end with an ellipsis when too long.
- The **Copy Claude Code command** button in the MCP panel no longer spills out of the sidebar: it takes the full width and its label wraps.

## [0.8.0] - 2026-11-30

### Changed

- **New look.** The navy and teal theme with rounded cards is replaced by a light, ink-on-paper design: near-white ground, white sheets edged by thin rules, corners of 4 px at most, sentence-case headers instead of small uppercase labels, ink buttons. The sidebar is dark in both themes. The fonts stay Inter and JetBrains Mono.
- **Light theme by default.** A new install opens in the light theme. The dark theme, now on warm blacks instead of navy, is still one click away in the sidebar; a theme already chosen in the browser is kept.
- **Colour only for what needs attention.** Red means behind or broken (consumer lag, under-replicated or offline partitions, errors) and green means healthy or catching up. A healthy topic no longer shows a "Healthy" label: an errored or under-replicated topic gets a red badge after its name and a tinted row.
- **Topic and group names in monospace.** Long names wrap after a `.`, `-` or `_`, never in the middle of a word.
- The cluster colour is a dot next to the cluster name in the sidebar and on the Clusters page, instead of a coloured edge.
- The topic and consumer group counts are shown next to **Topics** and **Consumer groups** in the sidebar.
- On the Overview and on a consumer group page the figures sit in one ruled strip instead of separate cards.

### Added

- **Change and trend columns.** Topics shows, per topic, the change of the message count since the previous read, the net change per minute and a small trend line; Consumer groups shows the change and trend of the lag, and a group's page shows them next to the total lag. Growing lag is red, shrinking lag is green. KafkaLens keeps no history: the lists are read every 30 seconds while the page is open (every 5 seconds with auto-refresh on Consumer groups) and the trend starts when the page is opened, as a note above each table says. Until two reads exist the column says "collecting…".

## [0.7.4] - 2026-11-30

### Added

- **Preview of an offset reset.** The **Reset offsets** dialog lists, per partition, the committed offset now, the offset after the reset and the lag that follows, with the total lag after the reset. The preview comes from the server, which computes the same offsets the reset would commit without committing them (`dryRun` on the reset endpoint), so it also works while consumers are connected; the reset itself stays disabled until they are stopped. The button names the action ("Reset 6 partitions to earliest") and the confirmation reports what moved and the resulting lag.
- **Delete a consumer group by typing its name**, as for topics. The confirmation explains that a consumer joining again with the same group ID starts from its `auto.offset.reset` position.

### Fixed

- **Pages no longer spill out of the window.** At common widths the Consumer groups header actions (Refresh, the state filter) and the Coordinator column, and the **Create topic** button at 1100 px, were cut off at the right edge. Tables now scroll inside their card, long topic and group names wrap, and long topic names in the Consumer groups list are cut with an ellipsis (the full name shows on hover).
- **The topics list is about half as tall.** The folder and delete buttons of a row sat on top of each other and doubled every row's height; about 14 topics now fit where 9 did at 1440 x 900. Names are drawn in the text colour instead of all in the accent colour.
- The confirm buttons of destructive actions are readable in the dark theme (the white text on light red was 2.8:1).

## [0.7.3] - 2026-11-26

### Added

- **Docker image.** `docker run -d -p 127.0.0.1:8093:8093 -v kafkalens-data:/data fededomm/kafkalens` serves the browser mode on `http://localhost:8093`, with MCP at `/mcp`; saved connections and the MCP token are kept in the `/data` volume. Images for amd64 and arm64 are published to Docker Hub at every release (`0.7.3`, `0.7` and `latest`). As in browser mode, only `localhost` is answered: LAN access is not supported. Inside the container `localhost` is the container itself: reach brokers running on the host through `host.docker.internal`.
- **KafkaLens in `docker-compose.yml`.** `docker compose up -d` also starts KafkaLens on `http://localhost:8093` next to the 3-broker development cluster; from inside it, the cluster's bootstrap is `kafka1:19092,kafka2:19092,kafka3:19092`. `make kafka` still starts the brokers only.
- `make retag TAG=v0.7.3` moves a release tag to the current commit and pushes it again, so the release workflows run again; it refuses while there are uncommitted changes.

### Changed

- **Go 1.27.4** (previously 1.27.3), franz-go 1.22.3 and `kadm` 1.20.0 (previously 1.22.2 and 1.19.0).

## [0.7.2] - 2026-11-23

### Added

- **Add or remove topics of a folder.** Pick a folder and use **Edit**: a checkbox per topic, the folder's topics first, with a filter and **Select all** for the topics it matches. The folder's prefix rules are listed with a button to remove them; topics a rule holds stay checked until the rule goes. Unchecking every topic deletes the folder as before; checking one again before closing brings it back.

## [0.7.1] - 2026-11-05

### Fixed

- **Consumer groups load when some topics are off-limits.** With ACLs, one topic the user may not describe, committed to by any group, failed the whole Consumer groups page (and the MCP `list_consumer_groups`) with `TOPIC_AUTHORIZATION_FAILED`. The same went for the page of a group reading such a topic. Now these topics only count no lag; the rest of the list shows.

## [0.7.0] - 2026-11-03

### Added

- **MCP server.** AI clients such as Claude Code, Claude Desktop (through `mcp-remote`), VS Code or Cursor can read your clusters: list clusters, topics and consumer groups, describe a topic or a group with its lag, read broker configs and browse messages with the UI's filters. The tools only read. Three prompts chain them: `cluster_health`, `inspect_topic`, `diagnose_lag`. It is on at every start; **MCP server** in the sidebar turns it off until the next start and copies the URL, the token and the `claude mcp add` command. Endpoint: `http://127.0.0.1:8089/mcp` in the desktop app (its only TCP port, loopback), `/mcp` next to the UI in browser mode. Clients send a bearer token kept in `mcp-token` next to `clusters.json`. Answers are sized for a model: at most 200 messages per browse (20 by default), keys, values and headers cut at 4 KB, lists filtered and capped, sensitive configs never sent. `mcp.enabled: false` (or `KAFKALENS_MCP_ENABLED=false`) turns it off for good.

## [0.6.2] - 2026-11-03

### Fixed

- **The topic page no longer scrolls.** It fits the window: the messages list and the inspector take the room left and scroll inside, and the Partitions, Configuration and Consumers tables scroll inside their card when they don't fit. The list used to have a guessed height, so the page always scrolled a little, more with **More options** open or on read-only clusters. Below 1100 px wide, where the list and the inspector stack, the page still scrolls.

## [0.6.1] - 2026-11-03

### Added

- **Delete the messages of many topics at once.** Check topics in the Topics list (the header box checks every topic shown) and use **Delete messages**, or pick a folder and use its **Delete messages** to empty every topic in it. One call to Kafka for all of them, after typing what the dialog asks; the topics and their configuration stay. Topics Kafka refuses (e.g. compacted) are reported and stay checked.

## [0.6.0] - 2026-11-02

### Added

- **Pick topics for a folder.** **New folder** has a dropdown with a checkbox per topic, a filter and **Select all**. The prefix is now optional and narrows the list: when topics are chosen, only those are saved; with none chosen, the prefix rule is saved as before.
- **Kafka errors are shown.** Browsing a topic you can't read (e.g. missing ACLs) reports the error instead of an empty result, and live tail stops with the message instead of staying silently "live". The Consumers tab of a topic shows when its groups could not be read.
- **Delete all messages of a topic.** **Delete messages** on the topic page empties every partition up to now, after typing the topic name; the topic, its partitions and configuration stay. Disabled on read-only clusters, internal topics and compacted topics (Kafka refuses it when `cleanup.policy` has no `delete`).
- **Binary headers.** Header values that are not UTF-8 travel as base64 (marked *base64*) instead of being corrupted, in the inspector, exports and **Re-send**.

### Changed

- **Confirmations in the app's look.** Deleting a folder, a consumer group or a connection asks in an app dialog instead of the browser's; deleting a topic uses the same dialog with the name to type. Navigating away cancels the question.
- **Re-send copies binary records faithfully**: the original bytes are produced, not their base64 text.
- **Lighter topic page and palette.** The topic page computes consumer lag only for that topic instead of every group of the cluster, and **Ctrl+K** loads only topic and group names.
- **Exports in the desktop app** confirm the saved path and report write errors.
- **Removing a connection** also forgets its favorites and folders.
- The Brokers card in Overview scrolls to the brokers table; sortable columns and *Import JSON* work from the keyboard.

### Fixed

- **Consumer groups with `:` `/` `@` `=` `+` in the name**: details, delete and offset reset now act on the right group (reset used to create a new group with the encoded name).
- **Offset reset**: *Time* without a date no longer resets to the earliest offset, negative offsets are refused, an offset below the log start is moved to it (consumers used to jump to the end), and changing topic resets the partition.
- **Transactional topics**: reading up to the end no longer waits 15 s and reports *partial*.
- **Produce dialog** shows the values it is about to send when reopened or used for Re-send.
- Pages no longer show data of the previous cluster, topic or group when a slow answer arrives after switching; the same for the messages filter while typing.
- Live tail: no runaway memory while paused or in a background tab, and quick Live/Stop toggles no longer leave a stream open.
- Double clicks no longer save a connection twice or send a message twice; Add partitions is disabled while running.
- Clearing the client certificate of a saved connection works; saving a config value without changes no longer sends an empty value; the broker config dialog no longer spins forever on error; *Test connection* results no longer appear in the next connection's dialog; the topic list keeps its length after starring a topic; the Consumers tab and the group list show group states and errors like the rest of the app.
- `clusters.json` is synced to disk before replacing the old file, and a failed save no longer changes the connections in memory.

### Security

- **Browser mode** only answers requests whose `Host` is `localhost` or a loopback IP and blocks cross-origin changes, so other web pages can't reach the API through DNS rebinding or cross-site POSTs. LAN access is not supported.

## [0.5.0] - 2026-11-02

### Added

- **Topic folders.** Group topics into named folders from the folder button on each row of the topic list; a topic can be in several folders. When folders exist, a selector next to the filters shows only the topics of one folder, and the trash button next to it deletes the folder (the topics are not touched). **New folder** creates a folder from a prefix (e.g. `orders.`): it holds every topic whose name starts with it, ignoring case like the search box, including topics created later, and those topics can't be taken out one by one. A folder is removed when its last topic is taken out. Like favorites, folders are saved per cluster in the local storage of the browser or desktop app.

## [0.4.0] - 2026-10-16

### Added

- **Themed date picker.** The date and time fields (the *Time* start position in Messages and the reset-to-time option for consumer groups) open a calendar that matches the app's light and dark themes, replacing the browser's picker. Dates can still be typed, picking a day keeps the time already entered, and **Now** / **Clear** are one click away.
- **Startup settings in `config.yaml`.** Listen address, opening the browser, the clusters file and the log level, read with viper. The browser mode reads `./config.yaml` or `-settings <file>`; every key can also be set with a `KAFKALENS_<SECTION>_<KEY>` environment variable (e.g. `KAFKALENS_SERVER_ADDR`); the existing `-addr`, `-config` and `-no-open` flags still work and take precedence. The desktop app embeds the file at build time and also reads the environment. Unknown keys and invalid values are reported at startup.
- **Version in the sidebar.** The app version is shown at the bottom left, under **Clusters**, and in the startup log line. It comes from `productVersion` in `wails.json`, so a release only bumps it there.
- **Logging.** Readable, aligned log lines (via zerolog), e.g. `10:58:50.375 WRN DELETE /api/c/ro/topics/x error="cluster is read-only" ms=0 status=403`. The browser mode logs to the console (colored on a terminal) and the desktop app also to `kafkalens.log` next to `clusters.json`; at startup a log over 10 MiB is moved to `kafkalens.log.1`. Failed calls and changes are logged with status, duration and error; `log.level: debug` (or `KAFKALENS_LOG_LEVEL=debug`) logs reads too.

### Changed

- **Simpler message search bar.** By default it shows only the text filter, **Fetch** and **Live tail**, and reads the newest 1,000 messages (previously 100). Start position (newest, oldest, offset, time), partition and message count are under **More options**. They apply only while the panel is open: closing it goes back to the defaults, and reopening it restores the previous choices.
- **Export buttons moved.** **Export messages** is now in the topic header, and **Export config** is in the toolbar of the *Configuration* tab.
- The message list no longer shows the keyboard hint or a focus outline. The ↑/↓ (and j/k) keys still move between messages.
- **Backend reorganized.** API routes now run on [chi](https://github.com/go-chi/chi), and the Go code is split into `internal/api`, `internal/kafka`, `internal/store` and `internal/config`. The API paths and responses are unchanged, except that unknown `/api` routes and wrong methods now get a JSON error (404 / 405) instead of a plain-text one.
- **Go 1.27.3.** The project now builds with Go 1.27.3 (previously 1.26.9), as set in `go.mod`; CI and the desktop build pick it up from there.

### Fixed

- The offset and time fields in the message search bar no longer shrink to nothing at some window widths (a regression in 0.3.0).
- Date and time fields use the theme colors instead of the system blue for the selected part.
- The topic list and the overview no longer fail with `TOPIC_AUTHORIZATION_FAILED` after opening a topic or consumer group whose lag involves topics you are not authorized on. They now read fresh metadata instead of the client cache, and start/end offsets are requested only for the listed topics.
- In the consumer group list, the row borders in the *Topics* column line up with the rest of the row again, and group names no longer wrap onto two lines.

### Security

- Updated dependencies flagged by `trivy fs`: `github.com/labstack/echo/v4` 4.16.1 (used by Wails), `golang.org/x/crypto` 0.57.0, `golang.org/x/net` 0.60.0, `golang.org/x/text` 0.42.0, and in the UI `zod` 4.6.6 (via `@angular/cli` / `@angular/build` 22.2.4).

## [0.3.1] - 2026-10-16

### Added

- **Export and import topic configuration.** **Export config** downloads `<topic>-export.json` with the partition count, replication factor and the configs set on the topic itself (values inherited from the broker are left out). In *Create topic*, **Import JSON** fills the dialog from that file, so a topic can be recreated on another cluster. The name is left for you to type, and the cleanup policy and retention selectors still override imported values.

## [0.3.0] - 2026-10-16

### Added

- **Message templates in Produce.** A new **Template** option renders the key, value and header values separately for each message, so sending N copies produces N different records. It uses Go `text/template` syntax with these functions: `{{uuid}}`, `{{i}}` (message index), `{{seq "a" "b"}}` (values in rotation), `{{pick "a" "b"}}` (random value), `{{randInt 1 100}}`, `{{now}}` (RFC 3339) and `{{unixMs}}`.
  While the option is on, the dialog lists the available functions and highlights template actions in the fields, marking invalid ones in red. JSON validation still works on templated values. Template errors are rejected before anything is sent, and the error names the field.

## [0.2.0] - 2026-10-13

### Added

- **Favorite topics.** Star a topic from the topic list or from its detail page. Favorites are pinned at the top of the list (keeping the chosen sort order among themselves), and a new **Favorites only** filter shows just them.
  Favorites are saved per cluster in the local storage of the browser or desktop app, so the browser and desktop modes keep separate lists.

### Changed

- **Faster topic list on large clusters.** The list now renders 200 rows at a time, with a **Show more** button at the bottom. Toggling filters on a cluster with 10,000 topics went from about 2 s to about 50 ms, and the time no longer grows with the number of topics. Search, filters, sorting and the topic count still cover every topic.

[0.8.1]: https://github.com/fededomm/kafkalens/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/fededomm/kafkalens/compare/v0.7.4...v0.8.0
[0.7.4]: https://github.com/fededomm/kafkalens/compare/v0.7.3...v0.7.4
[0.7.3]: https://github.com/fededomm/kafkalens/compare/v0.7.2...v0.7.3
[0.7.2]: https://github.com/fededomm/kafkalens/compare/v0.7.1...v0.7.2
[0.7.1]: https://github.com/fededomm/kafkalens/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/fededomm/kafkalens/compare/v0.6.2...v0.7.0
[0.6.2]: https://github.com/fededomm/kafkalens/compare/v0.6.1...v0.6.2
[0.6.1]: https://github.com/fededomm/kafkalens/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/fededomm/kafkalens/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/fededomm/kafkalens/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/fededomm/kafkalens/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/fededomm/kafkalens/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/fededomm/kafkalens/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/fededomm/kafkalens/compare/v0.1.1...v0.2.0
