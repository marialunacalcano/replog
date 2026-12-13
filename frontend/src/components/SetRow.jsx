import { useState } from "react";
import { Check } from "lucide-react";
import ConfirmModal from "./ConfirmModal.jsx";
import ErrorMessage from "./ErrorMessage.jsx";
import SetForm from "./SetForm.jsx";
import SetMenu from "./SetMenu.jsx";
import { formatWeight } from "../utilities.jsx";

// One line on every screen size: Set # | Reps | Weight | Done | ⋯ (same columns as the heading in ExerciseSection)
export const setGrid =
  "grid grid-cols-[28px_minmax(0,1fr)_minmax(0,1fr)_48px_48px] items-center gap-2 " +
  "lg:grid-cols-[48px_minmax(0,1fr)_minmax(0,1fr)_64px_64px] lg:gap-3";

const valueBox =
  "flex h-12 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-input-border " +
  "bg-background text-lg sm:text-xl font-semibold tabular-nums"; // 18px on phones so "102.5 kg" fits

// showUnit: the exercise mixes kg and lb, so each weight shows its own unit ("20 lb").
// onToggle / onUpdate / onDelete return an error message, or null when they worked.
export default function SetRow({ set, number, showUnit, onToggle, onUpdate, onDelete }) {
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
        <span className="text-center text-base font-semibold">
          <span className="sr-only">Set </span>{number}
        </span>
        <span className={valueBox}>
          <span className="sr-only">Reps </span>{set.reps}
        </span>
        <span className={valueBox}>
          <span className="sr-only">Weight </span>{formatWeight(set.weight)}
          {/* Screen readers always hear the unit; sighted users see it here or in the heading */}
          <span className={showUnit ? "text-xs font-medium text-muted" : "sr-only"}>{set.unit}</span>
        </span>
        {/* 48px hit area around the 32px box */}
        <label className="flex size-12 cursor-pointer items-center justify-center justify-self-center">
          <input type="checkbox" checked={set.completed} onChange={handleToggle} disabled={toggling}
            aria-label={`Completed, ${setLabel}`} className="peer sr-only" />
          <span className={`flex size-8 items-center justify-center rounded-lg border peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background peer-disabled:opacity-40 ${set.completed ? "border-accent bg-accent text-background" : "border-input-border"}`}>
            {set.completed && <Check aria-hidden="true" className="size-5" strokeWidth={3} />}
          </span>
        </label>
        <div className="justify-self-center">
          <SetMenu description={setLabel} onEdit={() => setEditing(true)} onDelete={() => setConfirming(true)} />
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
