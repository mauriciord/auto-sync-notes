# Deletion Sync Guide

`auto-sync-notes` keeps exported Markdown files aligned with the notes that still exist in Inkdrop.

## What Happens

When sync runs, the plugin:

1. Exports the current Inkdrop notes.
2. Builds a list of Markdown files that should exist.
3. Removes exported `.md` files that no longer match an Inkdrop note.
4. Stages changes with `git add -A`.
5. Commits and pushes the deletion to the configured GitHub branch.

The plugin also subscribes to Inkdrop note deletion events when the local database API supports it. If the deletion event includes the deleted note title, the plugin removes that file and pushes immediately. If not, cleanup still happens during the next manual or scheduled sync.

## Example

1. A note named `Meeting Notes` is exported as `Meeting Notes.md`.
2. You delete the note in Inkdrop.
3. The plugin removes `Meeting Notes.md` immediately when possible, or during the next sync.
4. The deletion is committed and pushed to GitHub.

## Troubleshooting

### The file still appears in GitHub

- Run **Export and Push Notes to GitHub** from the plugin menu.
- Confirm the configured branch is the one you are viewing on GitHub.
- Check that the GitHub token can push to the repository.

### The local file was not deleted

- Confirm the local export path points at the expected folder.
- Check file permissions in the export folder.
- Check Inkdrop developer console logs for `auto-sync-notes` messages.

### Git push failed

- Confirm Git is installed and available in your shell path.
- Confirm the repository is in `owner/name` format.
- Confirm the branch exists or that the token can create it.

## Recovery

Deleted notes are still recoverable from Git history after they have been pushed:

```bash
git log --all -- "Meeting Notes.md"
git show <commit>:"Meeting Notes.md"
```
