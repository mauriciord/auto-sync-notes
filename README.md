# auto-sync-notes

An Inkdrop 6 plugin that exports notes as Markdown files and keeps a GitHub repository in sync.

## Features

- Exports Inkdrop notes to local `.md` files.
- Pushes note additions, edits, and deletions to a GitHub repository.
- Runs on a configurable automatic interval.
- Adds menu and keymap commands for manual export and sync.
- Uses a configurable GitHub branch instead of assuming every backup repo uses `main`.

## Requirements

- Inkdrop `>=6 <7`
- Git installed locally
- A GitHub repository for the exported notes
- A GitHub personal access token with permission to push to that repository

## Configuration

Open **Preferences > Plugins > auto-sync-notes** and set:

- **Enable autosaving**: Turns scheduled sync on or off.
- **Autosave interval**: Interval in minutes.
- **GitHub Token**: Personal access token used for Git push authentication.
- **GitHub repository**: Repository in `owner/name` format, for example `mauriciord/inkdrop-notes-backup`.
- **GitHub branch**: Branch to push notes to. Defaults to `main`.
- **Local export path**: Folder where Markdown files are written. `~` is expanded to your home directory.

## Commands

- `auto-sync-notes:exportLocal`: Export notes to the local folder.
- `auto-sync-notes:exportAndPush`: Export notes and push changes to GitHub.
- `auto-sync-notes:toggle`: Enable or disable scheduled sync.

Default keybindings:

- `ctrl-alt-e`: Export locally.
- `ctrl-alt-p`: Export and push.
- `ctrl-alt-t`: Toggle scheduled sync.

## How Sync Works

On each manual or scheduled sync, the plugin:

1. Reads notes from Inkdrop.
2. Writes each note to a sanitized Markdown filename.
3. Removes exported `.md` files whose notes no longer exist.
4. Stages all changes with `git add -A`.
5. Commits pending changes.
6. Pushes the commit to the configured GitHub branch.

The plugin also tries to subscribe to Inkdrop note deletion events so deleted notes can be removed and pushed immediately. If Inkdrop does not provide enough deletion event detail, the next export still cleans up orphaned Markdown files.

## Development

Inspired by the original `dkp-consult/autopush-notes` Inkdrop plugin.

Useful local checks:

```bash
npm install --package-lock-only --ignore-scripts
npm pack --dry-run
node --check lib/auto-sync-notes.js
```

## License

MIT
