# Changelog

## 0.1.0

- Renamed the plugin to `auto-sync-notes`.
- Updated Inkdrop engine support to `>=6 <7`.
- Added package file whitelisting for published builds.
- Added configurable GitHub branch support.
- Expanded `~` in the local export path.
- Reworked Git execution to avoid shell interpolation.
- Stages deletions with `git add -A`.
- Added a defensive note deletion event listener with export-time cleanup fallback.

## 0.0.2

- Added cleanup of local Markdown files for notes that no longer exist.
- Improved Git sync so deletions are included in backup commits.

## 0.0.1

- Initial note export and GitHub backup behavior.
