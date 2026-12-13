import { useState } from "react";
import { Link, useLoaderData, useNavigate, useRevalidator } from "react-router-dom";
import { ArrowRight, Calendar, CalendarDays, ChevronRight, Dumbbell, Plus, RefreshCw, Trophy, Weight } from "lucide-react";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import ErrorState from "../components/ErrorState.jsx";
import LoadingList from "../components/LoadingList.jsx";
import Modal from "../components/Modal.jsx";
import StatCard from "../components/StatCard.jsx";
import WorkoutForm from "../components/WorkoutForm.jsx";
import { buttonPrimary, buttonPrimaryLarge, buttonSecondary, card, pageHeading, textLink } from "../components/styles.js";
import { canRepeat, createWorkout, formatDate, formatWeight, repeatWorkout } from "../utilities.jsx";

const rowStyle = "flex min-h-12 items-center gap-3 border-b border-border py-3 last:border-b-0";

export default function DashboardPage() {
  const dashboard = useLoaderData();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const [showForm, setShowForm] = useState(false);
  const [repeating, setRepeating] = useState(false);
  const [repeatError, setRepeatError] = useState("");

  const handleCreate = async (data) => {
    const result = await createWorkout(data);
    if (!result.error) {
      navigate(`/workouts/${result.data.id}`);
    }
    return result.error;
  };

  const handleRepeat = async () => {
    setRepeating(true);
    setRepeatError("");
    const result = await repeatWorkout(dashboard.last_workout.id);
    if (result.error) {
      setRepeatError(result.error);
      setRepeating(false);
    } else {
      navigate(`/workouts/${result.data.id}`);
    }
  };

  const renderContent = () => {
    if (revalidator.state === "loading") {
      return <LoadingList message="Loading your dashboard…" />;
    }
    if (!dashboard) {
      return (
        <ErrorState message="We couldn't load your dashboard."
          action={<button type="button" onClick={() => revalidator.revalidate()} className={buttonSecondary}>Try again</button>} />
      );
    }
    if (dashboard.recent_workouts.length === 0) {
      return (
        <section className={card}>
          <EmptyState icon={Dumbbell} title="Log your first workout"
            message="Start building your training history, track your progress and beat your best."
            action={
              <button type="button" onClick={() => setShowForm(true)} className={buttonPrimaryLarge}>
                <Plus aria-hidden="true" className="size-5" />
                New workout
              </button>
            } />
        </section>
      );
    }
    return <Summary dashboard={dashboard} repeating={repeating} repeatError={repeatError} onRepeat={handleRepeat} />;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className={pageHeading}>Welcome back</h1>
        <p className="mt-1 text-sm text-muted">Ready to train?</p>
      </div>
      {renderContent()}
      {showForm && (
        <Modal title="New workout" onClose={() => setShowForm(false)}>
          <WorkoutForm onSave={handleCreate} onCancel={() => setShowForm(false)} />
        </Modal>
      )}
    </div>
  );
}

// Every number comes from the server already in the user's preferred unit (dashboard.unit)
function Summary({ dashboard, repeating, repeatError, onRepeat }) {
  const { unit, last_workout: last } = dashboard;

  return (
    <>
      {/* Phone: the two counts side by side, weight below at full width; sm and up: three in a row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard icon={CalendarDays} label="Workouts this week" value={dashboard.workouts_this_week} />
        <StatCard icon={Weight} label="Weight lifted this week" value={formatWeight(dashboard.weight_this_week)} unit={unit}
          className="order-last col-span-2 sm:order-none sm:col-span-1" />
        <StatCard icon={Calendar} label="Workouts this month" value={dashboard.workouts_this_month} />
      </div>

      <section aria-labelledby="last-workout" className={`${card} space-y-4`}>
        <h2 id="last-workout" className="text-xl font-semibold">Last workout</h2>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-1 items-center gap-4">
            <div className="hidden size-14 shrink-0 items-center justify-center rounded-2xl border border-border bg-background text-accent sm:flex">
              <Dumbbell aria-hidden="true" className="size-7" />
            </div>
            <div className="min-w-0 flex-1">
              <Link to={`/workouts/${last.id}`} className="text-lg font-semibold break-words hover:underline">{last.name}</Link>
              <p className="flex items-center gap-2 text-sm text-muted">
                <Calendar aria-hidden="true" className="size-4" />
                {formatDate(last.date)}
              </p>
            </div>
            <p className="shrink-0 text-right">
              <span className="text-2xl font-bold tabular-nums">{formatWeight(last.total_weight)}</span>
              <span className="ml-1 text-sm text-muted">{unit}</span>
              <span className="block text-xs text-muted">Total weight</span>
            </p>
          </div>
          {canRepeat(last.date, last.set_count) && (
            <button type="button" onClick={onRepeat} disabled={repeating} className={`${buttonPrimary} w-full lg:w-56`}>
              <RefreshCw aria-hidden="true" className="size-5" />
              {repeating ? "Repeating…" : "Repeat"}
            </button>
          )}
        </div>
        <ErrorMessage message={repeatError} />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section aria-labelledby="records" className={card}>
          <h2 id="records" className="flex min-h-12 items-center text-xl font-semibold">Personal records</h2>
          {dashboard.personal_records.length === 0 ? (
            <p className="py-3 text-sm text-muted">Mark a set as completed to set your first record.</p>
          ) : (
            <ul>
              {dashboard.personal_records.map((record) => (
                <li key={record.exercise_name} className={rowStyle}>
                  <Trophy aria-hidden="true" className="size-5 shrink-0 text-accent" />
                  <span className="min-w-0 flex-1 font-semibold break-words">{record.exercise_name}</span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {formatWeight(record.weight)} <span className="text-sm font-normal text-muted">{unit}</span> × {record.reps}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="recent" className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2 id="recent" className="text-xl font-semibold">Recent workouts</h2>
            <Link to="/workouts?tab=history" className={textLink}>
              See all <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <ul>
            {dashboard.recent_workouts.map((workout) => (
              <li key={workout.id} className="border-b border-border last:border-b-0">
                <Link to={`/workouts/${workout.id}`} className="-mx-2 flex min-h-12 items-center gap-3 rounded-lg px-2 py-3 hover:bg-elevated">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold break-words">{workout.name}</span>
                    <span className="block text-xs text-muted">{formatDate(workout.date)}</span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {formatWeight(workout.total_weight)} <span className="text-sm font-normal text-muted">{unit}</span>
                  </span>
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
