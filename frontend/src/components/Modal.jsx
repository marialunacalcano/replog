import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { iconButton } from "./styles.js";

// A dialog built on the browser's <dialog>: showModal() keeps keyboard focus inside,
// Escape closes it, and focus goes back to the button that opened it.
// Phones: pinned near the top (a vertically centered dialog jumps when the iOS keyboard opens).
// It scrolls on its own (overscroll-contain stops that scroll passing to the page), and the
// backdrop has no blur: iOS Safari can misplace taps on layers drawn over a backdrop-filter.
// `centered` keeps it in the middle on phones too: only for dialogs without text fields
// (the delete confirmation), where the keyboard never opens. `wide` fits a video on large screens.
export default function Modal({ title, onClose, children, centered = false, wide = false }) {
  const placement = centered ? "m-auto" : "mx-auto mt-[max(1rem,env(safe-area-inset-top))] mb-auto sm:my-auto";
  const maxWidth = wide ? "max-w-3xl" : "max-w-md";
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
      className={`${placement} w-[calc(100%-2rem)] ${maxWidth} max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-3xl border border-border bg-surface p-6 text-foreground shadow-modal backdrop:bg-black/70`}>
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
