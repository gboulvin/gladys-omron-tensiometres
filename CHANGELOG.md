# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-05

### Added

- Omron cloud client (account email and password, token kept in memory): one `blood-pressure` device per profile, with systolic and diastolic pressure, pulse and irregular heartbeat, read at the configured interval.
- Scene triggers `new_measurement` and `high_blood_pressure` (140/90 mmHg or more), with a profile filter and the reading as variables.
- Scene actions `refresh_measurements` and `get_last_measurement`.
- Dashboard widget `last_measurement` (live tiles, ESC/ESH category, refresh button).
- "Test the connection" configuration action.
- Real catalog descriptions, manifest texts and documentation in English, French, German and Spanish; cover drawn for the integration.

### Changed

- Transport is now `cloud` only; the `GLADYS_PREFER_LOCAL` choice is gone.
- `@gladysassistant/integration-sdk` checked: 0.16.1 is already the latest version.

### Removed

- The template demo devices (weather station, switch, light, plug, motion sensor, camera), `src/weather.js` and their manifest entries, scenes, widget, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-omron-tensiometres/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-omron-tensiometres/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-omron-tensiometres/releases/tag/v1.1.0
