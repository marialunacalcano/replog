import { Calendar, Dumbbell, RefreshCw } from "lucide-react";
import { buttonPrimary } from "./styles.js";
import { formatDate } from "../utilities.jsx";

// One row in My workouts: a workout name, the last time it was done, and Repeat.
export default function MyWorkoutItem({ workout, repeating, onRepeat }) {
  return (
    <li className="flex min-h-16 items-center gap-3 border-b border-border px-4 py-3 last:border-b-0 lg:px-6">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
        <Dumbbell aria-hidden="true" className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold break-words">{workout.name}</p>
        <p className="flex items-center gap-1 text-xs text-muted">
          <Calendar aria-hidden="true" className="size-3.5" />
          Last: {formatDate(workout.last_date)}
        </p>
      </div>
      <button type="button" onClick={() => onRepeat(workout.id)} disabled={repeating}
        aria-label={`Repeat ${workout.name}`} className={buttonPrimary}>
        <RefreshCw aria-hidden="true" className="size-5" />
        {repeating ? "Repeating…" : "Repeat"}
      </button>
    </li>
  );
}
