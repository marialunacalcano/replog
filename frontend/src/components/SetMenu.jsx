import { useEffect, useId, useRef, useState } from "react";
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { iconButton } from "./styles.js";

const itemStyle =
  "flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-semibold " +
  "hover:bg-elevated focus:bg-elevated focus:outline-none";

// The ⋯ button at the end of a set row, with Edit and Delete.
// Closes on Escape (focus goes back to ⋯), on a tap or click outside, when focus leaves it, or after choosing.
// Arrow keys move between the two items. `description` says which set it is, for screen readers.
export default function SetMenu({ description, onEdit, onDelete }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const id = useId();

  // A tap or click anywhere outside closes it
  useEffect(() => {
    if (!open) {
      return;
    }
    const handlePointerDown = (event) => {
      if (!wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    // Opening puts keyboard focus on the first item
    menuRef.current.querySelector("[role=menuitem]").focus();
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  const handleKeyDown = (event) => {
    if (!open) {
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      buttonRef.current.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const items = [...menuRef.current.querySelectorAll("[role=menuitem]")];
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = (items.indexOf(document.activeElement) + step + items.length) % items.length;
      items[next].focus();
    }
  };

  // Tab moved focus to something outside: close. (relatedTarget is null when Safari taps a
  // button, which it never focuses; taps outside are handled by the pointerdown listener.)
  const handleBlur = (event) => {
    if (event.relatedTarget && !wrapperRef.current.contains(event.relatedTarget)) {
      setOpen(false);
    }
  };

  // Focus goes back to ⋯ first, so the delete dialog returns focus there when it closes
  const choose = (action) => {
    buttonRef.current.focus();
    setOpen(false);
    action();
  };

  return (
    <div ref={wrapperRef} onKeyDown={handleKeyDown} onBlur={handleBlur} className="relative">
      <button ref={buttonRef} type="button" onClick={() => setOpen(!open)}
        aria-label="Set options" aria-describedby={`${id}-description`}
        aria-haspopup="menu" aria-expanded={open} aria-controls={open ? `${id}-menu` : undefined}
        className={iconButton}>
        <Ellipsis aria-hidden="true" className="size-5" />
      </button>
      <span id={`${id}-description`} className="sr-only">{description}</span>
      {open && (
        <div ref={menuRef} id={`${id}-menu`} role="menu" aria-label="Set options"
          className="absolute top-full right-0 z-30 mt-1 w-44 rounded-xl border border-border bg-surface p-1 shadow-elevated">
          <button type="button" role="menuitem" onClick={() => choose(onEdit)} className={`${itemStyle} text-foreground`}>
            <Pencil aria-hidden="true" className="size-5 text-muted" />
            Edit set
          </button>
          <button type="button" role="menuitem" onClick={() => choose(onDelete)} className={`${itemStyle} text-danger`}>
            <Trash2 aria-hidden="true" className="size-5" />
            Delete set
          </button>
        </div>
      )}
    </div>
  );
}
