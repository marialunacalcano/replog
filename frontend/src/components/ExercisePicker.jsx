import { useId, useState } from "react";
import { Search } from "lucide-react";
import CategoryTag from "./CategoryTag.jsx";
import ErrorMessage from "./ErrorMessage.jsx";
import {
  buttonPrimaryLarge, buttonSecondary, input, inputInvalid, label, tabActive, tabInactive, tabList,
} from "./styles.js";
import { searchExercises } from "../utilities.jsx";

// Choose the exercise for a new set: from the wger library (saves its id, so the set gets a
// "Form video" link) or a custom name (id null). Calls onChange({ exercise_id, exercise_name }).
// It sits inside SetForm's <form>, so the search runs on Enter / the button without a form of its own.
export default function ExercisePicker({ exerciseName, onChange, error }) {
  const id = useId();
  const [mode, setMode] = useState("library");
  const [picked, setPicked] = useState(null);
  const [text, setText] = useState("");
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  const switchMode = (next) => {
    setMode(next);
    setPicked(null);
    onChange({ exercise_id: null, exercise_name: "" });
  };

  const runSearch = async () => {
    if (!text.trim()) {
      return;
    }
    setSearching(true);
    setSearchError("");
    const result = await searchExercises({ search: text.trim() });
    setSearching(false);
    if (result.error) {
      setSearchError(result.error);
      setResults(null);
    } else {
      setResults(result.data);
    }
  };

  // Enter in the search box searches instead of submitting the whole set form
  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      runSearch();
    }
  };

  const pick = (exercise) => {
    setPicked(exercise);
    onChange({ exercise_id: exercise.wger_id, exercise_name: exercise.name });
  };

  const unpick = () => {
    setPicked(null);
    onChange({ exercise_id: null, exercise_name: "" });
  };

  const renderLibrary = () => {
    if (picked) {
      return (
        <div className="flex items-center gap-3 rounded-xl border border-accent/40 bg-accent/5 p-3">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-semibold break-words">{picked.name}</p>
            <CategoryTag name={picked.category} />
          </div>
          <button type="button" onClick={unpick} className={buttonSecondary}>Change</button>
        </div>
      );
    }
    return (
      <div className="space-y-3">
        <label htmlFor={`${id}-search`} className={label}>Search the library</label>
        <div className="flex gap-2">
          <input id={`${id}-search`} type="search" placeholder="e.g., Bench press" maxLength={100}
            value={text} onChange={(e) => setText(e.target.value)} onKeyDown={handleKeyDown}
            aria-invalid={Boolean(error)} aria-describedby={`${id}-error`}
            className={error ? inputInvalid : input} />
          <button type="button" onClick={runSearch} disabled={searching} aria-label="Search"
            className={buttonPrimaryLarge}>
            <Search aria-hidden="true" className="size-5" />
          </button>
        </div>
        {searching && <p role="status" className="text-sm text-muted">Searching…</p>}
        <ErrorMessage message={searchError} />
        {!searching && results?.length === 0 && (
          <p role="status" className="text-sm text-muted">No exercises found. Try another name or use a custom name.</p>
        )}
        {!searching && results?.length > 0 && (
          <ul aria-label="Search results" className="max-h-60 overflow-y-auto rounded-xl border border-border">
            {results.map((exercise) => (
              <li key={exercise.wger_id} className="border-b border-border last:border-b-0">
                <button type="button" onClick={() => pick(exercise)}
                  className="flex min-h-12 w-full flex-col items-start px-3 py-2 text-left hover:bg-elevated">
                  <span className="font-semibold">{exercise.name}</span>
                  {exercise.category && <span className="text-xs text-muted">{exercise.category}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <fieldset className="space-y-3">
      <legend className={label}>Exercise <span className="text-danger">*</span></legend>
      <div role="radiogroup" aria-label="Where the exercise comes from" className={tabList}>
        <button type="button" role="radio" aria-checked={mode === "library"} onClick={() => switchMode("library")}
          className={mode === "library" ? tabActive : tabInactive}>
          From library
        </button>
        <button type="button" role="radio" aria-checked={mode === "custom"} onClick={() => switchMode("custom")}
          className={mode === "custom" ? tabActive : tabInactive}>
          Custom name
        </button>
      </div>

      {mode === "library" ? renderLibrary() : (
        <div>
          <label htmlFor={`${id}-name`} className={label}>Exercise name</label>
          <input id={`${id}-name`} type="text" maxLength={100} placeholder="e.g., Hotel-room push-ups"
            value={exerciseName} onChange={(e) => onChange({ exercise_id: null, exercise_name: e.target.value })}
            aria-invalid={Boolean(error)} aria-describedby={`${id}-error`}
            className={error ? inputInvalid : input} />
        </div>
      )}
      <ErrorMessage id={`${id}-error`} message={error} />
    </fieldset>
  );
}
