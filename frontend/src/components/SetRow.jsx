import { useState } from "react";
import { Check, Pencil, Trash2 } from "lucide-react";
import ConfirmModal from "./ConfirmModal.jsx";
import ErrorMessage from "./ErrorMessage.jsx";
import SetForm from "./SetForm.jsx";
import { iconButton, iconButtonDanger } from "./styles.js";
import { formatWeight } from "../utilities.jsx";

// Same columns as the heading row in ExerciseSection.
// Mobile: set, reps, weight, done on line 1; unit and actions on line 2.
// Desktop: one line; `lg:contents` lets line 2's items join the main grid.
export const setGrid =
  "grid grid-cols-[32px_minmax(0,1fr)_minmax(0,1fr)_48px] items-center gap-2 " +
  "lg:grid-cols-[48px_minmax(0,1fr)_minmax(0,1fr)_80px_96px_112px] lg:gap-3";

const valueBox =
  "flex h-12 min-w-0 items-center justify-center rounded-lg border border-input-border bg-background " +
  "text-xl font-semibold tabular-nums";

// onToggle / onUpdate / onDelete return an error message, or null when they worked.
export default function SetRow({ set, number, onToggle, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState("");
  const setLabel = `set ${number} of ${set.exercise_name}`;

  const handleToggle = async () => {
    setToggling(true);
    setError("");
    const toggleError = await onToggle(set);
    setToggling(false);
    if (toggleError) {
      setError(toggleError);
    }
  };

  const handleSave = async (values) => {
    const saveError = await onUpdate(set, values);
    if (!saveError) {
      setEditing(false);
    }
    return saveError;
  };

  if (editing) {
    return (
      <li className="rounded-lg border border-accent/40 bg-surface p-4">
        <h4 className="mb-4 text-base font-semibold">Edit set {number}</h4>
        <SetForm set={set} submitLabel="Save set" onSave={handleSave} onCancel={() => setEditing(false)} />
      </li>
    );
  }

  const rowColors = set.completed ? "bg-accent/5 border-accent/25" : "bg-surface border-border";

  return (
    <li className={`rounded-lg border p-2 ${rowColors}`}>
      <div className={setGrid}>
        <span className="text-center text-base font-semibold lg:order-1">
          <span className="sr-only">Set </span>{number}
        </span>
        <span className={`${valueBox} lg:order-2`}>
          <span className="sr-only">Reps </span>{set.reps}
        </span>
        <span className={`${valueBox} lg:order-3`}>
          <span className="sr-only">Weight </span>{formatWeight(set.weight)}
        </span>
        <label className="flex size-12 cursor-pointer items-center justify-center lg:order-5 lg:justify-self-center">
          <input type="checkbox" checked={set.completed} onChange={handleToggle} disabled={toggling}
            aria-label={`Completed, ${setLabel}`} className="peer sr-only" />
          <span className={`flex size-8 items-center justify-center rounded-lg border peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background peer-disabled:opacity-40 ${set.completed ? "border-accent bg-accent text-background" : "border-input-border"}`}>
            {set.completed && <Check aria-hidden="true" className="size-5" strokeWidth={3} />}
          </span>
        </label>
        <div className="col-span-4 flex items-center justify-end gap-1 lg:contents">
          <span className="mr-auto pl-2 text-sm text-muted lg:order-4 lg:mr-0 lg:pl-0 lg:text-center">
            <span className="sr-only">Unit </span>{set.unit}
          </span>
          <div className="flex justify-end gap-1 lg:order-6">
            <button type="button" onClick={() => setEditing(true)} aria-label={`Edit ${setLabel}`} className={iconButton}>
              <Pencil aria-hidden="true" className="size-5" />
            </button>
            <button type="button" onClick={() => setConfirming(true)} aria-label={`Delete ${setLabel}`} className={iconButtonDanger}>
              <Trash2 aria-hidden="true" className="size-5" />
            </button>
          </div>
        </div>
      </div>
      <ErrorMessage message={error} />

      {confirming && (
        <ConfirmModal title="Delete this set?" message={`Set ${number} of ${set.exercise_name} will be deleted.`}
          onConfirm={() => onDelete(set)} onCancel={() => setConfirming(false)} />
      )}
    </li>
  );
}
