import { useState } from "react";
import ErrorMessage from "./ErrorMessage.jsx";
import { buttonPrimary, buttonSecondary, input, inputInvalid, label, textarea } from "./styles.js";
import { todayLocal } from "../utilities.jsx";

// Used for both "New workout" and "Edit workout".
// onSave(data) returns an error message, or null when the save worked.
export default function WorkoutForm({ title, workout, onSave, onCancel }) {
  const [name, setName] = useState(workout?.name ?? "");
  const [date, setDate] = useState(workout?.date ?? todayLocal());
  const [notes, setNotes] = useState(workout?.notes ?? "");
  const [nameError, setNameError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!name.trim()) {
      setNameError("Name is required");
      return;
    }
    setNameError("");
    setSaving(true);
    const saveError = await onSave({ name: name.trim(), date, notes });
    if (saveError) {
      setError(saveError);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <h2 className="text-xl font-semibold">{title}</h2>

      <div>
        <label htmlFor="workout-name" className={label}>
          Name <span className="text-danger">*</span>
        </label>
        <input id="workout-name" type="text" maxLength={100} placeholder="e.g., Push, Legs, Travel – Upper body"
          value={name} onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(nameError)} aria-describedby="workout-name-error"
          className={nameError ? inputInvalid : input} />
        <ErrorMessage id="workout-name-error" message={nameError} />
      </div>

      <div>
        <label htmlFor="workout-date" className={label}>Date</label>
        <input id="workout-date" type="date" required value={date}
          onChange={(e) => setDate(e.target.value)} className={input} />
      </div>

      <div>
        <label htmlFor="workout-notes" className={label}>Notes (optional)</label>
        <textarea id="workout-notes" placeholder="Add notes (e.g., focus, status, etc.)"
          value={notes} onChange={(e) => setNotes(e.target.value)}
          className={textarea} />
      </div>

      <ErrorMessage message={error} />

      {/* Mobile: Save on top; wider screens: Cancel | Save */}
      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        <button type="submit" disabled={saving} className={`${buttonPrimary} w-full sm:flex-1`}>Save</button>
        <button type="button" onClick={onCancel} className={`${buttonSecondary} w-full sm:flex-1`}>Cancel</button>
      </div>
    </form>
  );
}
