"use babel";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");

const PACKAGE_NAME = "auto-sync-notes";
const CONFIG_PREFIX = `${PACKAGE_NAME}.`;
const DEFAULT_EXPORT_PATH = "~/Documents/InkdropNotes";
const DEFAULT_BRANCH = "main";
const INVALID_FILENAME_CHARS = /[/\\?%*:|"<>]/g;

module.exports = {
  backupInterval: null,
  autoBackupEnabled: false,
  commandSubscription: null,
  noteDeleteSubscription: null,

  activate() {
    this.autoBackupEnabled = this.getConfig("autoBackupEnabled");
    const intervalInMinutes = this.getBackupInterval();

    console.log("auto-sync-notes activated:", {
      autoBackupEnabled: this.autoBackupEnabled,
      intervalInMinutes,
    });

    if (this.autoBackupEnabled) {
      this.enableAutoBackup(intervalInMinutes);
    }

    this.commandSubscription = inkdrop.commands.add(document.body, {
      "auto-sync-notes:exportLocal": () => this.exportNotesLocally(),
      "auto-sync-notes:exportAndPush": () => this.exportAndPushNotes(),
      "auto-sync-notes:toggle": () => this.toggleAutoBackup(),
    });

    this.subscribeToNoteDeletion();
  },

  deactivate() {
    this.disableAutoBackup({ notify: false });
    this.disposeSubscription(this.commandSubscription);
    this.disposeSubscription(this.noteDeleteSubscription);
    this.commandSubscription = null;
    this.noteDeleteSubscription = null;
  },

  getConfig(key) {
    return inkdrop.config.get(`${CONFIG_PREFIX}${key}`);
  },

  setConfig(key, value) {
    inkdrop.config.set(`${CONFIG_PREFIX}${key}`, value);
  },

  getBackupInterval() {
    const interval = Number(this.getConfig("backupInterval"));
    return Number.isFinite(interval) && interval >= 1 ? interval : 5;
  },

  getGitHubBranch() {
    const branch = String(this.getConfig("githubBranch") || "").trim();
    return branch || DEFAULT_BRANCH;
  },

  getExportPath() {
    return this.resolveExportPath(this.getConfig("localExportPath"));
  },

  resolveExportPath(configuredPath) {
    const exportPath = String(configuredPath || DEFAULT_EXPORT_PATH).trim();

    if (exportPath === "~") {
      return os.homedir();
    }

    if (exportPath.startsWith("~/")) {
      return path.join(os.homedir(), exportPath.slice(2));
    }

    return exportPath;
  },

  sanitizeNoteTitle(title) {
    const sanitized = String(title || "Untitled Note")
      .replace(INVALID_FILENAME_CHARS, "-")
      .trim();

    return sanitized || "Untitled Note";
  },

  getNoteFilename(note) {
    return `${this.sanitizeNoteTitle(note.title)}.md`;
  },

  getLocalDB() {
    return inkdrop.main.dataStore.getLocalDB();
  },

  async startBackup() {
    console.log("Starting notes sync...");

    try {
      await this.exportAndPushNotes();
    } catch (error) {
      console.error("Error during notes sync:", error);
    }
  },

  toggleAutoBackup() {
    if (this.autoBackupEnabled) {
      this.disableAutoBackup({ notify: false });
      this.autoBackupEnabled = false;
      this.setConfig("autoBackupEnabled", false);
      this.showNotificationSafely("Auto sync disabled");
      return;
    }

    const intervalInMinutes = this.getBackupInterval();
    this.enableAutoBackup(intervalInMinutes);
    this.autoBackupEnabled = true;
    this.setConfig("autoBackupEnabled", true);
    this.showNotificationSafely("Auto sync enabled");
  },

  enableAutoBackup(intervalInMinutes) {
    const safeInterval = Number.isFinite(Number(intervalInMinutes))
      ? Math.max(Number(intervalInMinutes), 1)
      : this.getBackupInterval();

    this.disableAutoBackup({ notify: false });

    const intervalInMilliseconds = safeInterval * 60 * 1000;
    this.backupInterval = setInterval(() => {
      console.log("Starting scheduled notes sync...");
      this.startBackup();
    }, intervalInMilliseconds);

    console.log(
      `Automatic notes sync enabled every ${safeInterval} minute(s).`,
    );
  },

  disableAutoBackup(options = {}) {
    if (!this.backupInterval) {
      return;
    }

    clearInterval(this.backupInterval);
    this.backupInterval = null;
    console.log("Automatic notes sync disabled.");

    if (options.notify !== false) {
      this.showNotificationSafely("Auto sync disabled");
    }
  },

  showNotificationSafely(message) {
    try {
      if (typeof message !== "string" || message.trim() === "") {
        console.error("Invalid notification message");
        return;
      }

      if (inkdrop && inkdrop.notifications) {
        inkdrop.notifications.add({
          message,
          type: "info",
          dismissable: true,
        });
      }
    } catch (error) {
      console.error("Error displaying notification:", error);
    }
  },

  async exportNotesLocally() {
    const exportPath = this.getExportPath();
    console.log("Exporting notes locally to:", exportPath);

    const db = this.getLocalDB();
    const allNotes = await db.notes.all({ limit: 10000 });
    const notesArray = Array.isArray(allNotes.docs) ? allNotes.docs : [];

    fs.mkdirSync(exportPath, { recursive: true });

    const currentNoteFiles = new Set();

    notesArray.forEach((note) => {
      if (note._deleted) {
        return;
      }

      const filename = this.getNoteFilename(note);
      const notePath = path.join(exportPath, filename);
      fs.writeFileSync(notePath, note.body || "", "utf8");
      currentNoteFiles.add(filename);
    });

    const removedCount = this.cleanupDeletedNotes(
      exportPath,
      currentNoteFiles,
    );
    console.log(
      `Notes export completed: ${currentNoteFiles.size} exported, ${removedCount} removed.`,
    );
  },

  cleanupDeletedNotes(exportPath, currentNoteFiles) {
    try {
      const files = fs.readdirSync(exportPath);
      const mdFiles = files.filter((file) => file.endsWith(".md"));
      let removedCount = 0;

      mdFiles.forEach((file) => {
        if (!currentNoteFiles.has(file)) {
          const filePath = path.join(exportPath, file);
          console.log("Removing deleted note file:", file);
          fs.unlinkSync(filePath);
          removedCount += 1;
        }
      });

      return removedCount;
    } catch (error) {
      console.error("Error cleaning up deleted notes:", error);
      return 0;
    }
  },

  subscribeToNoteDeletion() {
    try {
      const db = this.getLocalDB();

      if (!db || typeof db.onChange !== "function") {
        console.warn(
          "auto-sync-notes could not subscribe to note deletion events.",
        );
        return;
      }

      this.noteDeleteSubscription = db.onChange((change) => {
        const deleted = change.deleted || (change.doc && change.doc._deleted);

        if (change.doc && change.doc.doctype === "note" && deleted) {
          this.handleNoteDeletion(change.doc);
        }
      });
    } catch (error) {
      console.error("Error subscribing to note deletion events:", error);
    }
  },

  async handleNoteDeletion(deletedNote) {
    if (!deletedNote || !deletedNote.title) {
      console.warn(
        "Deleted note event did not include a title; cleanup will run on next export.",
      );
      return;
    }

    const exportPath = this.getExportPath();
    const filename = this.getNoteFilename(deletedNote);
    const notePath = path.join(exportPath, filename);

    try {
      if (fs.existsSync(notePath)) {
        fs.unlinkSync(notePath);
        console.log("Local note backup deleted:", notePath);
      }

      await this.pushNotesToGitHub(
        `Delete note: ${this.sanitizeNoteTitle(deletedNote.title)}`,
      );
    } catch (error) {
      console.error("Error syncing deleted note:", error);
    }
  },

  async exportAndPushNotes() {
    await this.exportNotesLocally();
    await this.pushNotesToGitHub("Sync Inkdrop notes");
  },

  async pushNotesToGitHub(commitMessage = "Sync Inkdrop notes") {
    const githubToken = this.getConfig("githubToken");
    const githubRepo = this.getConfig("githubRepo");
    const githubBranch = this.getGitHubBranch();
    const exportPath = this.getExportPath();

    if (!githubToken || !githubRepo) {
      console.error("GitHub token or repository is not configured.");
      return;
    }

    fs.mkdirSync(exportPath, { recursive: true });
    await this.ensureGitRepository(exportPath, githubToken, githubRepo);
    await this.runGit(["add", "-A"], exportPath);

    const status = await this.runGit(["status", "--porcelain"], exportPath);
    if (!status.trim()) {
      console.log("No changes detected, nothing to push.");
      return;
    }

    await this.runGit(["commit", "-m", commitMessage], exportPath);
    await this.runGit(
      ["push", "-u", "origin", `HEAD:${githubBranch}`],
      exportPath,
    );
    console.log(`Notes pushed to GitHub branch ${githubBranch}.`);
  },

  async ensureGitRepository(exportPath, githubToken, githubRepo) {
    if (!fs.existsSync(path.join(exportPath, ".git"))) {
      console.log("Initializing Git repository...");
      await this.runGit(["init"], exportPath);
    }

    const remoteUrl = `https://${encodeURIComponent(
      githubToken,
    )}@github.com/${githubRepo}.git`;

    let hasOrigin = true;
    try {
      await this.runGit(["remote", "get-url", "origin"], exportPath, {
        logErrors: false,
      });
    } catch (error) {
      hasOrigin = false;
    }

    if (hasOrigin) {
      await this.runGit(
        ["remote", "set-url", "origin", remoteUrl],
        exportPath,
      );
    } else {
      await this.runGit(["remote", "add", "origin", remoteUrl], exportPath);
    }
  },

  runGit(args, cwd, options = {}) {
    return new Promise((resolve, reject) => {
      execFile("git", args, { cwd }, (error, stdout, stderr) => {
        if (error) {
          if (options.logErrors !== false) {
            console.error(`Error executing git ${args.join(" ")}:`, stderr);
          }

          reject(error);
          return;
        }

        resolve(stdout);
      });
    });
  },

  disposeSubscription(subscription) {
    if (!subscription) {
      return;
    }

    if (typeof subscription.dispose === "function") {
      subscription.dispose();
    } else if (typeof subscription.unsubscribe === "function") {
      subscription.unsubscribe();
    } else if (typeof subscription.cancel === "function") {
      subscription.cancel();
    } else if (typeof subscription === "function") {
      subscription();
    }
  },
};
