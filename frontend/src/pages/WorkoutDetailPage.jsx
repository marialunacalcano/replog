import { useState } from "react";
import { Link, useLoaderData, useNavigate, useOutletContext } from "react-router-dom";
import { Calendar, ChevronLeft, Dumbbell, FileText, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import ConfirmModal from "../components/ConfirmModal.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import ErrorState from "../components/ErrorState.jsx";
import ExerciseSection from "../components/ExerciseSection.jsx";
import Modal from "../components/Modal.jsx";
import SetForm from "../components/SetForm.jsx";
import WorkoutForm from "../components/WorkoutForm.jsx";
import {
  buttonDangerOutline, buttonPrimary, buttonPrimaryLarge, buttonSecondary, card, pageHeading,
} from "../components/styles.js";
import {
  calculateTotal, canRepeat, createSet, deleteSet, deleteWorkout, formatDate, formatWeight, repeatWorkout, updateSet, updateWorkout,
} from "../utilities.jsx";

const backLink = (
  <Link to="/workouts" className="inline-flex min-h-12 items-center gap-1 text-sm font-semibold text-muted hover:text-foreground">
    <ChevronLeft aria-hidden="true" className="size-5" />
    Workouts
  </Link>
);

// Sets grouped by exercise, in the order each exercise first appears.
// "Bench press" and "bench  Press" go in the same group. The group's exerciseId is the
// first library id found in it (null if every set has a custom name).
const groupByExercise = (sets) => {
  const groups = new Map();
  for (const set of sets) {
    const key = set.exercise_name.trim().replace(/\s+/g, " ").toLowerCase();
    if (!groups.has(key)) {
      groups.set(key, { name: set.exercise_name, exerciseId: null, sets: [] });
    }
    const group = groups.get(key);
    group.sets.push(set);
    group.exerciseId = group.exerciseId ?? set.exercise_id;
  }
  return [...groups.entries()];
};

export default function WorkoutDetailPage() {
  const workout = useLoaderData();
  if (!workout) {
    return (
      <div className="space-y-4">
        {backLink}
        <ErrorState message="We couldn't load this workout. It may have been deleted."
          action={<Link to="/workouts" className={buttonSecondary}>Back to workouts</Link>} />
      </div>
    );
  }
  // A new key (after Repeat opens the copy) starts the page with fresh state
  return <WorkoutDetail key={workout.id} initialWorkout={workout} />;
}

function WorkoutDetail({ initialWorkout }) {
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const [workout, setWorkout] = useState(initialWorkout);
  const [sets, setSets] = useState(initialWorkout.sets);
  // From the server on load, then recalculated on the device after each set change
  const [total, setTotal] = useState(initialWorkout.total_weight);
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [addingExercise, setAddingExercise] = useState(false);
  const [repeating, setRepeating] = useState(false);
  const [repeatError, setRepeatError] = useState("");
  const unit = workout.total_weight_unit;

  const changeSets = (newSets) => {
    setSets(newSets);
    setTotal(calculateTotal(newSets, unit));
  };

  // ---------- Workout ----------

  const handleUpdateWorkout = async (data) => {
    const result = await updateWorkout(workout.id, data);
    if (!result.error) {
      setWorkout(result.data);
      setEditing(false);
    }
    return result.error;
  };

  const handleDeleteWorkout = async () => {
    const result = await deleteWorkout(workout.id);
    if (!result.error) {
      navigate("/workouts");
    }
    return result.error;
  };

  const handleRepeat = async () => {
    setRepeating(true);
    setRepeatError("");
    const result = await repeatWorkout(workout.id);
    if (result.error) {
      setRepeatError(result.error);
      setRepeating(false);
    } else {
      navigate(`/workouts/${result.data.id}`);
    }
  };

  // ---------- Sets ----------

  const handleAddExercise = async (values) => {
    const result = await createSet(workout.id, { ...values, completed: false });
    if (!result.error) {
      changeSets([...sets, result.data]);
      setAddingExercise(false);
    }
    return result.error;
  };

  // "+ Add set" copies the previous set of the same exercise, unchecked
  const handleAddSet = async (lastSet) => {
    const result = await createSet(workout.id, {
      exercise_id: lastSet.exercise_id,
      exercise_name: lastSet.exercise_name,
      reps: lastSet.reps,
      weight: lastSet.weight,
      unit: lastSet.unit,
      completed: false,
    });
    if (!result.error) {
      changeSets([...sets, result.data]);
    }
    return result.error;
  };

  const replaceSet = async (set, changes) => {
    const result = await updateSet(workout.id, set.id, changes);
    if (!result.error) {
      changeSets(sets.map((s) => (s.id === set.id ? result.data : s)));
    }
    return result.error;
  };

  const handleToggle = (set) => replaceSet(set, { completed: !set.completed });

  const handleDeleteSet = async (set) => {
    const result = await deleteSet(workout.id, set.id);
    if (!result.error) {
      changeSets(sets.filter((s) => s.id !== set.id));
    }
    return result.error;
  };

  const groups = groupByExercise(sets);
  const addExerciseButton = (
    <button type="button" onClick={() => setAddingExercise(true)} className={`${buttonPrimaryLarge} w-full`}>
      <Plus aria-hidden="true" className="size-5" />
      Add exercise
    </button>
  );

  return (
    <div className="space-y-6">
      {backLink}

      <header className={`${card} flex flex-col gap-6 lg:flex-row lg:items-center`}>
        <div className="flex min-w-0 flex-1 gap-4">
          <div className="hidden size-16 shrink-0 items-center justify-center rounded-2xl border border-border bg-background text-accent sm:flex">
            <Dumbbell aria-hidden="true" className="size-8" />
          </div>
          <div className="min-w-0 space-y-2">
            <h1 className={`${pageHeading} break-words`}>{workout.name}</h1>
            <p className="flex items-center gap-2 text-sm text-muted">
              <Calendar aria-hidden="true" className="size-4" />
              {formatDate(workout.date)}
            </p>
            {workout.notes && (
              <p className="flex items-start gap-2 rounded-lg bg-background px-3 py-2 text-sm">
                <FileText aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
                <span className="break-words whitespace-pre-line">{workout.notes}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex items-baseline justify-between gap-3 rounded-xl bg-background px-4 py-3 lg:flex-col lg:items-start lg:bg-transparent lg:px-6 lg:border-l lg:border-border lg:rounded-none">
          <span className="text-sm text-muted">Total</span>
          <p aria-live="polite"
            className="text-[40px] leading-[44px] font-bold tabular-nums text-accent">
            {formatWeight(total)} <span className="text-xl font-semibold text-muted">{unit}</span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:w-64">
          {/* Uses the live sets, so deleting the last set hides Repeat right away */}
          {canRepeat(workout.date, sets.length) && (
            <button type="button" onClick={handleRepeat} disabled={repeating} className={`${buttonPrimary} col-span-2`}>
              <RefreshCw aria-hidden="true" className="size-5" />
              {repeating ? "Repeating…" : "Repeat workout"}
            </button>
          )}
          <button type="button" onClick={() => setEditing(true)} className={buttonSecondary}>
            <Pencil aria-hidden="true" className="size-5" />
            Edit
          </button>
          <button type="button" onClick={() => setConfirmingDelete(true)} className={buttonDangerOutline}>
            <Trash2 aria-hidden="true" className="size-5" />
            Delete
          </button>
          <div className="col-span-2"><ErrorMessage message={repeatError} /></div>
        </div>
      </header>

      {groups.length === 0 ? (
        <section className={card}>
          <EmptyState icon={Dumbbell} title="No exercises yet"
            message="Add your first exercise and its first set. The total counts completed sets only."
            action={addExerciseButton} />
        </section>
      ) : (
        <>
          {groups.map(([key, group]) => (
            <ExerciseSection key={key} name={group.name} exerciseId={group.exerciseId} sets={group.sets} onAddSet={handleAddSet}
              onToggle={handleToggle} onUpdate={replaceSet} onDelete={handleDeleteSet} />
          ))}
          {addExerciseButton}
        </>
      )}

      {editing && (
        <Modal title="Edit workout" onClose={() => setEditing(false)}>
          <WorkoutForm workout={workout} onSave={handleUpdateWorkout} onCancel={() => setEditing(false)} />
        </Modal>
      )}

      {addingExercise && (
        <Modal title="Add exercise" onClose={() => setAddingExercise(false)}>
          <SetForm defaultUnit={user?.preferred_unit ?? "kg"} submitLabel="Add exercise"
            onSave={handleAddExercise} onCancel={() => setAddingExercise(false)} />
        </Modal>
      )}

      {confirmingDelete && (
        <ConfirmModal title="Delete this workout?" message="Its sets will be deleted too."
          onConfirm={handleDeleteWorkout} onCancel={() => setConfirmingDelete(false)} />
      )}
    </div>
  );
}
