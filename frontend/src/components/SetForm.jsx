import { useId, useState } from "react";
import ErrorMessage from "./ErrorMessage.jsx";
import { buttonPrimary, buttonSecondary, input, inputInvalid, label, tabActive, tabInactive, tabList } from "./styles.js";

// Exercise name, reps, weight and unit. Used to edit a set and to add a new exercise.
// onSave(values) returns an error message, or null when the save worked.
export default function SetForm({ set, defaultUnit, submitLabel, onSave, onCancel }) {
  const id = useId();
  const [exerciseName, setExerciseName] = useState(set?.exercise_name ?? "");
  const [reps, setReps] = useState(set ? String(set.reps) : "");
  // The API sends weights as strings ("60.00"); Number() shows them as 60
  const [weight, setWeight] = useState(set ? String(Number(set.weight)) : "");
  const [unit, setUnit] = useState(set?.unit ?? defaultUnit);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const validate = () => {
    const found = {};
    if (!exerciseName.trim()) {
      found.exerciseName = "Exercise is required";
    }
    if (!/^\d+$/.test(reps) || Number(reps) < 1) {
      found.reps = "Reps must be a whole number, at least 1";
    }
    if (weight.trim() === "" || Number.isNaN(Number(weight)) || Number(weight) < 0) {
      found.weight = "Weight must be 0 or more";
    }
    return found;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }
    setSaving(true);
    const saveError = await onSave({
      exercise_name: exerciseName.trim(),
      reps: Number(reps),
      weight: Number(weight),
      unit,
    });
    if (saveError) {
      setError(saveError);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor={`${id}-name`} className={label}>Exercise <span className="text-danger">*</span></label>
        <input id={`${id}-name`} type="text" maxLength={100} placeholder="e.g., Bench press"
          value={exerciseName} onChange={(e) => setExerciseName(e.target.value)}
          aria-invalid={Boolean(errors.exerciseName)} aria-describedby={`${id}-name-error`}
          className={errors.exerciseName ? inputInvalid : input} />
        <ErrorMessage id={`${id}-name-error`} message={errors.exerciseName} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-reps`} className={label}>Reps</label>
          <input id={`${id}-reps`} type="text" inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)}
            aria-invalid={Boolean(errors.reps)} aria-describedby={`${id}-reps-error`}
            className={`${errors.reps ? inputInvalid : input} text-center tabular-nums`} />
          <ErrorMessage id={`${id}-reps-error`} message={errors.reps} />
        </div>
        <div>
          <label htmlFor={`${id}-weight`} className={label}>Weight</label>
          <input id={`${id}-weight`} type="text" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)}
            aria-invalid={Boolean(errors.weight)} aria-describedby={`${id}-weight-error`}
            className={`${errors.weight ? inputInvalid : input} text-center tabular-nums`} />
          <ErrorMessage id={`${id}-weight-error`} message={errors.weight} />
        </div>
      </div>

      <fieldset>
        <legend className={label}>Unit</legend>
        <div role="radiogroup" className={tabList}>
          {["kg", "lb"].map((option) => (
            <button key={option} type="button" role="radio" aria-checked={unit === option}
              onClick={() => setUnit(option)} className={unit === option ? tabActive : tabInactive}>
              {option}
            </button>
          ))}
        </div>
      </fieldset>

      <ErrorMessage message={error} />

      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        <button type="submit" disabled={saving} className={`${buttonPrimary} w-full sm:flex-1`}>{submitLabel}</button>
        <button type="button" onClick={onCancel} className={`${buttonSecondary} w-full sm:flex-1`}>Cancel</button>
      </div>
    </form>
  );
}
