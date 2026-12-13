import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { iconButton } from "./styles.js";

// A centered dialog built on the browser's <dialog>: showModal() keeps keyboard focus inside,
// Escape closes it, and focus goes back to the button that opened it.
export default function Modal({ title, onClose, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      // React has already removed the dialog, so the browser can't do this for us
      opener?.focus();
    };
  }, []);

  // Escape fires "cancel"; let React decide when the dialog goes away
  const handleCancel = (event) => {
    event.preventDefault();
    onClose();
  };

  return (
    <dialog ref={dialogRef} onCancel={handleCancel} aria-labelledby={titleId}
      className="m-auto w-[calc(100%-2rem)] max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl border border-border bg-surface p-6 text-foreground shadow-modal backdrop:bg-black/70 backdrop:backdrop-blur-sm">
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 id={titleId} className="pt-2 text-xl font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className={`${iconButton} -mr-3 -mt-1`}>
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
