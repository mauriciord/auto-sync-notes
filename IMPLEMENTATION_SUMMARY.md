# Implementation Summary

## Overview

`auto-sync-notes` is an Inkdrop 6 plugin that exports notes to Markdown and syncs the export folder to GitHub with Git.

## Package Changes

- Package name: `auto-sync-notes`
- Main entrypoint: `lib/auto-sync-notes.js`
- Inkdrop engine: `>=6 <7`
- Repository metadata: `https://github.com/mauriciord/auto-sync-notes.git`
- Published files are explicitly whitelisted in `package.json`.
- Runtime dependency on `node-fetch` was removed because the plugin syncs through local Git.

## Runtime Changes

- All config reads and writes use the `auto-sync-notes.*` namespace.
- Commands were renamed to:
  - `auto-sync-notes:exportLocal`
  - `auto-sync-notes:exportAndPush`
  - `auto-sync-notes:toggle`
- Local export paths expand `~` to the user's home directory.
- Git commands use `execFile("git", args)` instead of interpolated shell strings.
- Sync uses `git add -A` so deletions are staged.
- Push targets the configured `githubBranch`, defaulting to `main`.
- The plugin updates the `origin` remote URL when repository or token settings change.
- Command and deletion-event subscriptions are disposed during deactivation.

## Deletion Sync

The plugin removes Markdown files for deleted Inkdrop notes in two ways:

1. During every export, it compares current note filenames against existing `.md` files and removes orphaned files.
2. When Inkdrop exposes a note deletion event with the deleted note title, it removes and pushes the file immediately.

If a deletion event does not include the title, the export-time cleanup path still reconciles the backup folder.

## Verification

Recommended checks:

```bash
npm install --package-lock-only --ignore-scripts
node --check lib/auto-sync-notes.js
npm pack --dry-run
```
