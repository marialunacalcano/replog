import { useState } from "react";
import { Calendar, Dumbbell, Pencil, Trash2 } from "lucide-react";
import ErrorMessage from "./ErrorMessage.jsx";
import WorkoutForm from "./WorkoutForm.jsx";
import { iconButton, iconButtonDanger } from "./styles.js";
import { formatDate, formatWeight } from "../utilities.jsx";

// One row in the history list. onUpdate / onDelete return an error message or null.
export default function WorkoutItem({ workout, unit, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async (data) => {
    const saveError = await onUpdate(workout.id, data);
    if (!saveError) {
      setEditing(false);
    }
    return saveError;
  };

  const handleDelete = async () => {
    // Simple confirmation for now; the styled modal comes in Step 10
    if (!window.confirm("Delete this workout? Its sets will be deleted too.")) {
      return;
    }
    const deleteError = await onDelete(workout.id);
    if (deleteError) {
      setError(deleteError);
    }
  };

  if (editing) {
    return (
      <li className="border-b border-border py-4 last:border-b-0">
        <WorkoutForm title="Edit workout" workout={workout} onSave={handleSave} onCancel={() => setEditing(false)} />
      </li>
    );
  }

  return (
    <li className="border-b border-border py-3 last:border-b-0">
      <div className="flex items-center gap-3">
        <div className="hidden size-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent sm:flex">
          <Dumbbell aria-hidden="true" className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words">{workout.name}</p>
          <p className="flex items-center gap-1 text-xs text-muted">
            <Calendar aria-hidden="true" className="size-3.5" />
            {formatDate(workout.date)}
          </p>
        </div>
        <p className="shrink-0 text-base font-semibold tabular-nums">
          {formatWeight(workout.total_weight)} <span className="text-sm font-normal text-muted">{unit}</span>
        </p>
        <button type="button" onClick={() => setEditing(true)} aria-label={`Edit ${workout.name}`} className={iconButton}>
          <Pencil aria-hidden="true" className="size-5" />
        </button>
        <button type="button" onClick={handleDelete} aria-label={`Delete ${workout.name}`} className={iconButtonDanger}>
          <Trash2 aria-hidden="true" className="size-5" />
        </button>
      </div>
      <ErrorMessage message={error} />
    </li>
  );
}
