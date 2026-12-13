import { CircleCheck, X } from "lucide-react";
import { iconButton } from "./styles.js";

// Green success message with a close button. Screen readers announce it (role="status").
export default function Alert({ message, onClose }) {
  return (
    <div role="status"
      className="flex items-center gap-3 rounded-xl border border-success/40 bg-success/10 py-1 pl-3 text-sm text-foreground">
      <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
      <span className="flex-1">{message}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss message" className={iconButton}>
        <X aria-hidden="true" className="size-5" />
      </button>
    </div>
  );
}
