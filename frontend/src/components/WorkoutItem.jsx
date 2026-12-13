import { Link } from "react-router-dom";
import { Calendar, ChevronRight, Dumbbell } from "lucide-react";
import { formatDate, formatWeight } from "../utilities.jsx";

// One row in the History list; the whole row opens the workout.
// Desktop lines up with the column headings in WorkoutsPage (Workout / Date / Total weight).
export default function WorkoutItem({ workout }) {
  return (
    <li className="border-b border-border last:border-b-0">
      <Link to={`/workouts/${workout.id}`}
        className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-elevated lg:grid lg:grid-cols-[40px_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_24px] lg:px-6">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
          <Dumbbell aria-hidden="true" className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words">{workout.name}</p>
          <p className="flex items-center gap-1 text-xs text-muted lg:hidden">
            <Calendar aria-hidden="true" className="size-3.5" />
            {formatDate(workout.date)}
          </p>
        </div>
        <p className="hidden items-center gap-2 text-sm text-muted lg:flex">
          <Calendar aria-hidden="true" className="size-4" />
          {formatDate(workout.date)}
        </p>
        <p className="shrink-0 text-base font-semibold tabular-nums lg:text-right">
          {formatWeight(workout.total_weight)}{" "}
          <span className="text-sm font-normal text-muted">{workout.total_weight_unit}</span>
        </p>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted" />
      </Link>
    </li>
  );
}
