# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- `src/heartbeat-manager.js`: new module-level singleton sending a periodic (60s) "heartbeat" to the backend integration via `hass.callService('idf_mobilite_assistant', 'refresh', {})`, so the companion integration ([idf-mobilite-assistant](https://github.com/yyrkoon94/idf-mobilite-assistant)) can call the PRIM API only while at least one card is actually displayed. A single shared interval is used regardless of how many `idf-mobilite-card` instances are mounted on the same panel (deduplicated via a shared instance registry). Card visibility is tracked with an `IntersectionObserver` (rather than only `connectedCallback`/`disconnectedCallback`) since some Lovelace dashboard strategies keep inactive views mounted in the DOM with `display: none`. The service call is feature-detected (`hass.services['idf_mobilite_assistant']?.refresh`) so the card keeps working unchanged against backend versions that don't support it yet. Debouncing heartbeats received less than a minute apart (e.g. from several devices showing the same dashboard), with a 5% tolerance, is the backend's responsibility.
- `idf-mobilite.js`: added `connectedCallback()`, wired the heartbeat instance registration/observer, and extended `disconnectedCallback()` / `updated()` to keep the heartbeat manager in sync with the card's visibility and latest `hass` reference.
- **Unlimited entities list**: the card now supports an arbitrary number of stops via a new `entities` array config option, similar to the built-in `entities` and `history-graph` Lovelace cards. Each item accepts `entity`, `exclude_lines`, `exclude_lines_ref`, and (depending on `lineType`) `included_destination`, `show_only_included`, `nb_departure`, `max_delay`, `show_hour_departure`, `show_hour_departure_index`, `show_departure_platform`, `group_destination`, `group_destination_name`.
- `src/config-migration.js`: new shared module providing `migrateLegacyConfig()`, `isLegacyConfig()`, `createEmptyEntityConfig()` and `normalizeConfig()`, converting the legacy flat `entity` / `second_entity` config (with `_first_line` / `_second_line` suffixed options) into the new `entities[]` array. Used by both `idf-mobilite.js` and `idf-mobilite-card-editor.js` to guarantee full backward compatibility: existing YAML configurations keep working unchanged and are transparently upgraded in memory.
- `idf-mobilite-card-editor.js`: the "Premier arrêt" / "Second arrêt" tabs have been replaced by a single "Arrêts" tab showing an ordered, editable list of entities — mirroring the `hui-entity-editor` UX of native HA cards while keeping the existing Siri-sensor filtering (`getRestSiriSensors()`). Each row exposes reorder (▲/▼), edit (✎) and delete (✕) actions; a dedicated `ha-entity-picker` at the bottom adds new stops. Editing a row opens an inline sub-editor panel (entity picker + line-filtering + RER/BUS-specific options) with a back button, without leaving the editor.
- `rollup.config.js`: added `@rollup/plugin-replace` to automatically inject the version from `package.json` into the bundle at build time. The hardcoded version string in `src/idf-mobilite.js` has been replaced by the `__VERSION__` token, ensuring the console banner always displays the correct version without any manual update.
- `parser-rer.js`: added `journeyKey` (`FramedVehicleJourneyRef.DatedVehicleJourneyRef`) extraction and propagation through the RER/train model, ported from upstream commit `0b6cb65` ("Suite des travaux sur les messages").
- `src/images/status/`: added four IDFM-style severity SVG icons (`no_service.svg`, `significant_delays.svg`, `disrupted.svg`, `information.svg`), imported and bundled through `src/images/index.js`, ported from upstream commit `0b6cb65`.
- New `enable_message_carousel` and `max_tabs` card options: messages can now be displayed as a rotating tabbed carousel (sidebar with line/mode icons, one tab per message, automatic rotation every 20s, click-to-select, vertical ping-pong scroll for long texts), ported and adapted from upstream commit `0b6cb65`. Adapted to the fork's `images` embedding mechanism, and to preserve the fork's message deduplication, filtering and date-based sorting pipeline (`render-message.js`, `render-style.js`, `idf-mobilite.js`, `idf-mobilite-card-editor.js`).
- `idf-mobilite-card-editor.js`: added UI controls for the new carousel mode ("Activer le carrousel de messages" switch and "Nombre maximum d'onglets visibles" number input), with the existing "Ne pas faire défiler les messages" switch now hidden when the carousel is enabled.
- `idf-mobilite.js`: added `disconnectedCallback()` to clear the carousel rotation interval when the card is removed from the DOM, preventing a dangling timer (fork-only addition, not present upstream).

### Changed
- `idf-mobilite.js`: `render()`, `createRERContent()` and `createBUSContent()` now iterate over `config.entities` instead of the previous hard-coded first/second-entity blocks. `getCardSize()` is now based on the number of configured entities instead of the length of the (now removed) `entity` string.
- `render-rer.js` / `render-bus.js`: `renderRER()` / `renderBUS()` signature changed from `(model, config, images, secondEntity)` to `(model, config, entityConfig, images, index, total)`. The `secondEntity` boolean has been replaced by `index`/`total` semantics (the last-update header and rounded corners are shown for `index === 0`; per-line options such as `show_hour_departure*`, `show_departure_platform*` and `group_destination*` are now read from the per-entity `entityConfig` instead of `_first_line` / `_second_line` suffixed global config keys).
- `README.md`: documented the new `entities` array format, the per-entity options, and the automatic backward-compatibility migration; updated the full YAML example.
- `render-message.js`: `getSeverityBadge()` now renders the severity as an `<img>` referencing the bundled SVG icons from the `images` object instead of an emoji `<span>` badge, ported and adapted from upstream commit `0b6cb65` (upstream used raw image URLs; adapted here to the fork's base64 image-embedding mechanism).
- `render-style.js`: added `.severity-icon` CSS class for the new SVG severity icons, and a full CSS block for the message carousel (`.idf-message-container`, sidebar, tabs, header, vertical scroll animation).

### Fixed
- `parser-rer.js`: filtered out "ghost" cancelled trains (`state === "cancelled"` with no `ExpectedArrivalTime`, not `VehicleAtStop`, and `RecordedAtTime` older than 5 minutes), avoiding stale cancellation entries lingering in the departures list. Ported from upstream commit `0b6cb65`.
- `parser-rer.js`: filtered out duplicate mission entries sharing the same `journeyKey` within a line/destination group, preventing the same train from appearing twice. Ported from upstream commit `0b6cb65`.

## [1.3.0] - 2026-07-10

### Fixed
- `render-message.js`: messages with severity other than `NO_SERVICE` or `SIGNIFICANT_DELAYS` are now correctly routed to the `Commercial` category instead of `Perturbation`.

### Changed
- `parser-messages.js`: `updated_at` and `published_at` (from `application_periods[0].begin`) fields of Navitia disruptions are now propagated into every parsed message object.
- `render-message.js`: messages within each category (`Perturbation`, `Information`, `Commercial`) are now sorted by descending date (`updated_at` first, then `published_at`), so the most recently published messages appear first.
- Images bundled via Rollup (`@rollup/plugin-url`): all PNG and SVG images are now base64-encoded and embedded directly into the `dist/idf-mobilite.js` bundle. Raw GitHub URLs (`raw.githubusercontent.com`) have been removed. A new `src/images/index.js` module centralises all image imports and exports an `images` object used by the renderers (`render-bus.js`, `render-rer.js`, `render-message.js`). The `rollup-plugin-copy-assets` plugin has been replaced by `@rollup/plugin-url`.
- `dist/` added to `.gitignore` and removed from git tracking: the build folder is no longer versioned; it is generated on the fly by the CI during releases.
- `.github/workflows/release.yml`: the zip packaging step has been removed (no longer needed since images are embedded in `idf-mobilite.js`); the release now publishes `dist/idf-mobilite.js` directly as an asset.

### Added
- `src/images/trainsq.png` and `src/images/trainsq_white.png` added and referenced in `src/images/index.js`.

## [1.2.3] - 2026-07-08



## [1.2.0] - 2026-07-08

### Changed
- `.github/workflows/release.yml`: when publishing a prerelease (tag containing `-`, e.g. `v1.2.0-beta.1`), the `[Unreleased]` section in `CHANGELOG.md` is no longer renamed to the version number, `package.json` is not bumped, and no commit is pushed. The release notes are taken from the `[Unreleased]` section content.
- `package.json`: updated `license` field from `MIT` to `GPL-3.0-only` to match the actual `LICENSE` file (GNU General Public License v3).
- `hacs.json`: updated minimum required Home Assistant version from `2025.5.1` to `2022.11.0`, which corresponds to the oldest HA release supporting `<ha-input>` (the most restrictive HA component used in the card editor). Lit 2.8.0 is bundled and does not add any additional constraint.

### Removed
- `@rollup/plugin-babel`, `@rollup/plugin-commonjs` and `@rollup/plugin-json` rollup plugins removed from `rollup.config.js` and `package.json`: the source code uses only standard ES modules with no `require()`, no JSON imports, and no Babel-specific syntax, making these plugins unnecessary for the build.

### Added
- `AGENTS.md` and `.github/copilot-instructions.md` with a rule requiring every code change to be accompanied by a `CHANGELOG.md` update under the `[Unreleased]` section (Keep a Changelog format)

### Fixed
- `tgv-white.png` renamed to `tgv_white.png` to match the naming convention used by all other `_white` variants — the TGV icon was broken in `wall_panel` mode due to this mismatch
- HACS installation: only `idf-mobilite.zip` (containing `idf-mobilite.js` + `images/`) is uploaded as release asset; `hacs.json` uses `zip_release: true` with `filename: idf-mobilite.js` so HACS downloads the zip, extracts all files (including `images/`), and registers the correct JS resource URL

### Documentation
- Moved README images into a dedicated `images/` folder
- Updated README image links to use relative URIs instead of absolute GitHub raw URLs
- Removed unused images from the repository root (`areacode.png`, `cardeditor_old.png`, `cardeditor_old2.png`, `lineref1.png`, `lineref2.png`, `screenshot3.png`, `stoparea1.png`, `stoparea2.png`)
- Identified and documented unused images in `src/images/`: `info.png`, `tgv-white.png` (naming bug), `trainsq.png`, `trainsq_white.png`

## [1.1.1] - 2026-07-08

### Added

- Add a github action for release management.

## [1.1.0] - 2026-07-08

### Fixed
- Improve fixed scroll layout with vertical stacking for messages panel

### Documentation
- Add full YAML configuration reference to README

## [1.0.0] - 2026-07-08

### Added
- **Companion Integration support** — full compatibility with [IDF Mobilité Assistant](https://github.com/yyrkoon94/idf-mobilite-assistant) (100% UI configuration, automatic entity creation, integrated stop search)
- **New card editor** — fully rewritten with tabbed navigation (First stop / Second stop / Messages), dynamic options per line type (BUS / RER / SNCF), advanced filters (lines, references, destinations), multi-entity support for messages
- **Full PRIM message support** — select multiple message entities, filter by text, display disruptions / alerts / info messages separately, option to disable scrolling
- Display options: screen mode, borderless mode, station display, platform, time, grouping
- Replacement bus support for RER/SNCF lines
- Native disruption management through the companion integration
- RER/SNCF line status management

### Changed
- Complete rework of the card architecture for better maintainability and clarity
- Modernised UI (Shoelace components + Home Assistant style)
- Improved REST sensor detection (Siri / disruptions)
- Better handling of conditional options in the editor
- Improved compatibility with Home Assistant light and dark themes

### Fixed
- Several display inconsistencies
- Line and reference filtering
- Switch behaviour in the card editor
- Grouped destination display
- StopArea / StopPoint support
- Terminus display
- RER wall panel display
- Local SVG icons restored after regression

## [0.1.0] - 2026-06-19

### Added
- Initial public release of the forked card
- Bus line rendering
- RER line rendering
- Basic card editor
- Local SVG transport icons

### Fixed
- README images
- Missing SVG icons added

[Unreleased]: https://github.com/bontiv/lovelace-idf-mobilite/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/bontiv/lovelace-idf-mobilite/compare/v0.1.0...v1.0.0
[0.1.0]: https://github.com/bontiv/lovelace-idf-mobilite/releases/tag/v0.1.0
