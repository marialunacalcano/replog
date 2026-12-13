import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CirclePlay, Dumbbell, Plus } from "lucide-react";
import ErrorMessage from "./ErrorMessage.jsx";
import SetRow, { setGrid } from "./SetRow.jsx";
import { buttonAccentOutline, card, textLink } from "./styles.js";

// One exercise in a workout: its heading, its sets in order, and "+ Add set".
// exerciseId (the wger id, or null for a custom name) adds a "Form video" link to the exercise page.
// onAddSet(lastSet) returns an error message, or null when it worked.
export default function ExerciseSection({ name, exerciseId, sets, onAddSet, onToggle, onUpdate, onDelete }) {
  const location = useLocation();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  const handleAddSet = async () => {
    setAdding(true);
    setError("");
    const addError = await onAddSet(sets[sets.length - 1]);
    setAdding(false);
    if (addError) {
      setError(addError);
    }
  };

  return (
    <section aria-label={name} className={`${card} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h3 className="flex min-w-0 items-center gap-3 text-xl font-semibold break-words">
          <Dumbbell aria-hidden="true" className="size-6 shrink-0 text-accent" />
          {name}
        </h3>
        {exerciseId && (
          <Link to={`/exercises/${exerciseId}`} state={{ backTo: location.pathname, backLabel: "Workout" }}
            aria-label={`Form video for ${name}`} className={textLink}>
            <CirclePlay aria-hidden="true" className="size-5" />
            Form video
          </Link>
        )}
      </div>

      <div aria-hidden="true" className={`${setGrid} px-2 text-xs font-medium text-muted`}>
        <span className="text-center lg:order-1">Set</span>
        <span className="text-center lg:order-2">Reps</span>
        <span className="text-center lg:order-3">Weight</span>
        <span className="hidden text-center lg:order-4 lg:block">Unit</span>
        <span className="text-center lg:order-5">Done</span>
        <span className="hidden text-right lg:order-6 lg:block lg:pr-4">Actions</span>
      </div>

      <ul className="space-y-2">
        {sets.map((set, index) => (
          <SetRow key={set.id} set={set} number={index + 1} onToggle={onToggle} onUpdate={onUpdate} onDelete={onDelete} />
        ))}
      </ul>

      <ErrorMessage message={error} />
      <button type="button" onClick={handleAddSet} disabled={adding} className={`${buttonAccentOutline} w-full`}>
        <Plus aria-hidden="true" className="size-5" />
        {adding ? "Adding…" : "Add set"}
      </button>
    </section>
  );
}
