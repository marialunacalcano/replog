import { useState } from "react";
import { CirclePlay, Dumbbell, Plus } from "lucide-react";
import ErrorMessage from "./ErrorMessage.jsx";
import FormVideo from "./FormVideo.jsx";
import Modal from "./Modal.jsx";
import SetRow, { setGrid } from "./SetRow.jsx";
import { buttonAccentOutline, card, textLink } from "./styles.js";

// One exercise in a workout: its heading, its sets in order, and "+ Add set".
// exerciseId (the wger id, or null for a custom name) adds a "Form video" button that plays the video
// in a modal (with "Muscles worked"), so the workout stays where it was. Nothing is requested until it opens.
// onAddSet(lastSet) returns an error message, or null when it worked.
export default function ExerciseSection({ name, exerciseId, sets, onAddSet, onToggle, onUpdate, onDelete }) {
  const [adding, setAdding] = useState(false);
  const [watching, setWatching] = useState(false);
  // One unit for every set -> "Weight (lb)" in the heading; mixed -> each weight shows its unit
  const units = new Set(sets.map((set) => set.unit));
  const sharedUnit = units.size === 1 ? sets[0].unit : null;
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
          <button type="button" onClick={() => setWatching(true)} aria-label={`Form video for ${name}`} className={textLink}>
            <CirclePlay aria-hidden="true" className="size-5" />
            Form video
          </button>
        )}
      </div>

      <div aria-hidden="true" className={`${setGrid} px-2 text-xs font-medium text-muted`}>
        <span className="text-center">Set</span>
        <span className="text-center">Reps</span>
        <span className="text-center">{sharedUnit ? `Weight (${sharedUnit})` : "Weight"}</span>
        <span className="text-center">Done</span>
        <span />
      </div>

      <ul className="space-y-2">
        {sets.map((set, index) => (
          <SetRow key={set.id} set={set} number={index + 1} showUnit={!sharedUnit} onToggle={onToggle} onUpdate={onUpdate} onDelete={onDelete} />
        ))}
      </ul>

      <ErrorMessage message={error} />
      <button type="button" onClick={handleAddSet} disabled={adding} className={`${buttonAccentOutline} w-full`}>
        <Plus aria-hidden="true" className="size-5" />
        {adding ? "Adding…" : "Add set"}
      </button>

      {watching && (
        <Modal title={`${name} form video`} onClose={() => setWatching(false)} centered wide>
          <FormVideo wgerId={exerciseId} exerciseName={name} />
        </Modal>
      )}
    </section>
  );
}
