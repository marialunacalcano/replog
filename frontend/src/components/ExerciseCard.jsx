import { Link } from "react-router-dom";
import { BicepsFlexed, ChevronRight, Dumbbell } from "lucide-react";
import CategoryTag from "./CategoryTag.jsx";

// One exercise in the library. `backTo` is the library URL with its search, so Back returns to the same results.
export default function ExerciseCard({ exercise, backTo }) {
  return (
    <li>
      <Link to={`/exercises/${exercise.wger_id}`} state={{ backTo, backLabel: "Exercise library" }}
        className="flex h-full items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card hover:bg-elevated">
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-base font-semibold break-words">{exercise.name}</p>
          <CategoryTag name={exercise.category} />
          {exercise.muscles.length > 0 && (
            <p className="flex items-start gap-2 text-sm text-muted">
              <BicepsFlexed aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span><span className="sr-only">Muscles: </span>{exercise.muscles.join(", ")}</span>
            </p>
          )}
          {exercise.equipment.length > 0 && (
            <p className="flex items-start gap-2 text-sm text-muted">
              <Dumbbell aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span><span className="sr-only">Equipment: </span>{exercise.equipment.join(", ")}</span>
            </p>
          )}
        </div>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted" />
      </Link>
    </li>
  );
}
