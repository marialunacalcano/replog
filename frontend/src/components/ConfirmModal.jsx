import { useState } from "react";
import { Trash2 } from "lucide-react";
import ErrorMessage from "./ErrorMessage.jsx";
import Modal from "./Modal.jsx";
import { buttonDanger, buttonSecondary } from "./styles.js";

// "Are you sure?" before deleting. onConfirm() returns an error message, or null when it worked.
export default function ConfirmModal({ title, message, onConfirm, onCancel }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const handleConfirm = async () => {
    setDeleting(true);
    setError("");
    const deleteError = await onConfirm();
    if (deleteError) {
      setError(deleteError);
      setDeleting(false);
    }
  };

  return (
    <Modal title={title} onClose={onCancel} centered>
      <div className="flex items-center gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-danger/15 text-danger">
          <Trash2 aria-hidden="true" className="size-6" />
        </div>
        <p className="text-sm text-muted">{message}</p>
      </div>
      <ErrorMessage message={error} />
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button type="button" onClick={onCancel} className={buttonSecondary}>Cancel</button>
        <button type="button" onClick={handleConfirm} disabled={deleting} className={buttonDanger}>
          {deleting ? "Deleting…" : "Delete"}
        </button>
      </div>
    </Modal>
  );
}
