# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- A selectable run limit for the schema check and both translation runs:
  `GET /data/schema-candidates` takes `limit` and reports `limit`/`truncated`,
  `GET /ui/candidates` takes `limit`, and both hidden task types take `max_items`
  (`100`, `200`, `500` or `1000`; absent = `100`).
- `GET /data/schema-candidates` narrows to the caller's selection with the repeated
  `translation_types` query key (for example
  `?translation_types=object_type&translation_types=status`; absent = all six kinds).
- Schema settings show AI translation as a tab named "AI-Translation"; opening a schema's
  settings sends no plugin request until the tab is opened. The tab checks missing translations
  only when its Check button is pressed, with a limit dropdown (`100`, `200`, `500` or `1000`
  items; default `100`). A truncated result reads "at least N", and a result becomes stale when
  the selection, the limit, a review change or a run changes it without re-checking by itself.
  The interface translation action offers the same limit dropdown and bounds its start.

### Changed

- The schema check on demand stops after `limit` entities that still need a run instead of
  walking the whole inventory; when it stops, the per-kind counts are lower bounds ("at least"),
  which `truncated` announces. Entities whose missing pairs all already wait for review cost no
  slot of the limit, because they cost no provider call in a run.
- A schema run is no longer unbounded: at most `max_items` entities reach the provider and the
  run finishes normally at the bound. A task started without `max_items` (for example a retry of
  a task created before the limit existed) still stops at `100`.
- A UI run plans at most `max_items` eligible keys instead of a fixed `100`; the candidate
  block's `eligible_total`/`missing_total` stay whole-filter counts and `has_more` refers to the
  chosen bound. The UI apply request accepts a block of up to `1000` items — the largest
  selectable step — so a reviewed biggest block can be committed in one call.
- The field translation action asks for its status only once an entity id is present.

### Compatibility

- Requires IndraMesh Core 1.0.3 (plugin API 1.0.3).

## [1.2.0] - 2026-12-14

### Changed

- `GET /data/runs` and `GET /ui/runs` answer `200` with a `null` body when no run exists
  instead of `404 not_found`. A caller without the record `read` decision still receives `403`,
  with and without a run, so the empty answer never reveals whether a run exists. The bundled
  browser client keeps treating a `404` as "no run" as well, so the older answer form remains
  tolerated.

### Compatibility

- Plugin version 1.2.0 requires IndraMesh Core 1.0.3.
- It declares `api_version` 1.0.3.

## [1.1.0] - 2026-12-05

### Added

- A confirmation before every AI translation run, on both the schema settings section and the translation admin action: the translation runs as a background task, takes a few minutes, and the result is suggestions to review.
- A visible queued indicator from the moment a run is confirmed, and a hint after two minutes without progress that the run is waiting for a worker.
- A dismissible finished result; failures and stops stay visible until the next run.
- An overlay review of the suggestions: schema data suggestions open in a plugin-owned dialog, and interface texts open in the Core review modal on IndraMesh Core 1.0.3 and later, with the table review otherwise.

### Fixed

- The hierarchy tree's translation mode is editable again after a default-language change, including a `?lang=` direct call.

### Compatibility

- Plugin version 1.1.0 requires IndraMesh Core 1.0.0.
- The overlay review of interface texts uses the Core 1.0.3 review modal and falls back to the table review on Core 1.0.2.
- It declares `api_version` 1.0.0.

## [1.0.1] - 2026-11-09

### Fixed

- Deleting a language now removes its suggestions, dismissals and run summaries.

## [1.0.0] - 2026-11-01

The initial public release of the AI Translation plugin.

### Added

- AI-assisted translation suggestions for schema data, generated and reviewed before anything is written.
- AI-assisted translation suggestions for UI strings, behind a permission separate from the data suggestions.
- Bulk suggestion runs that appear as observable Core task types in the task list, with progress and history.
- Suggestions kept in the plugin's own table, so manual data and UI translation keeps working with the plugin disabled.

**Compatibility:** plugin version 1.0.0 requires IndraMesh Core 1.0.0.
It declares `api_version` 1.0.0.
