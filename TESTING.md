# Testing Guide

Use this checklist when testing `auto-sync-notes` inside Inkdrop.

## Prerequisites

- Inkdrop 6 is installed.
- The plugin is installed or linked locally.
- Git is installed.
- A GitHub backup repository exists.
- Plugin preferences are configured:
  - GitHub Token
  - GitHub repository
  - GitHub branch
  - Local export path

## Manual Test Cases

### Export Locally

1. Create or edit a note in Inkdrop.
2. Run **Export Notes Locally**.
3. Confirm a matching `.md` file appears in the export folder.

Expected result: The local Markdown file contains the note body.

### Export And Push

1. Create or edit a note in Inkdrop.
2. Run **Export and Push Notes to GitHub**.
3. Check the configured GitHub branch.

Expected result: A commit named `Sync Inkdrop notes` appears with the exported note changes.

### Scheduled Sync Toggle

1. Run **Enable / Disable** from the plugin menu.
2. Confirm the Inkdrop notification shows the new state.
3. Wait for the configured interval.

Expected result: Scheduled sync runs only while the toggle is enabled.

### Deleted Note Cleanup

1. Create a note named `Delete Test`.
2. Run **Export and Push Notes to GitHub**.
3. Delete the note in Inkdrop.
4. Run **Export and Push Notes to GitHub** again if the deletion was not pushed immediately.

Expected result: `Delete Test.md` is removed locally and from the configured GitHub branch.

### Special Characters

1. Create a note named `Test: Note? With* Characters`.
2. Run **Export Notes Locally**.

Expected result: The exported filename replaces invalid filesystem characters with `-`.

### Branch Configuration

1. Set **GitHub branch** to a test branch name.
2. Run **Export and Push Notes to GitHub**.

Expected result: The commit is pushed to that branch.

## Local Package Checks

Run these from the repository root:

```bash
node --check lib/auto-sync-notes.js
npm pack --dry-run
```

## Debugging

Open Inkdrop developer tools and watch for `auto-sync-notes` logs. Git command failures are logged with stderr output.
