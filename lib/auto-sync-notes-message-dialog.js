"use babel";

const React = require("react");
const { useEffect, useCallback, useState } = React;
const { logger, useModal } = require("inkdrop");
const { Dialog } = inkdrop.components.classes;

const AutoSyncNotesMessageDialog = (props) => {
  const modal = useModal();
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (props.autoBackupEnabled) {
      setStatus("Auto sync is enabled");
    } else {
      setStatus("Auto sync is disabled");
    }
  }, [props.autoBackupEnabled]);

  const closeModal = useCallback(() => {
    modal.close();
    logger.debug("AutoSyncNotes modal closed.");
  }, [modal]);

  useEffect(() => {
    const sub = inkdrop.commands.add(document.body, {
      "auto-sync-notes:toggle": modal.show,
    });
    return () => sub.dispose();
  }, [modal]);

  return (
    <Dialog {...modal.state} onBackdropClick={closeModal}>
      <Dialog.Title>Auto Sync Notes</Dialog.Title>
      <Dialog.Content>{status}</Dialog.Content>
      <Dialog.Actions>
        <button className="ui button" onClick={closeModal}>
          Close
        </button>
      </Dialog.Actions>
    </Dialog>
  );
};

module.exports = AutoSyncNotesMessageDialog;
