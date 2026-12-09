import { useState } from "react";
import { useLoaderData, useOutletContext } from "react-router-dom";
import { Dumbbell, Plus } from "lucide-react";
import WorkoutForm from "../components/WorkoutForm.jsx";
import WorkoutItem from "../components/WorkoutItem.jsx";
import { buttonPrimary, card } from "../components/styles.js";
import { createWorkout, deleteWorkout, updateWorkout } from "../utilities.jsx";

// Same order as the API: newest date first, then newest created
const newestFirst = (list) => [...list].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

export default function WorkoutsPage() {
  const { user } = useOutletContext();
  const [workouts, setWorkouts] = useState(useLoaderData());
  const [showForm, setShowForm] = useState(false);
  const unit = user?.preferred_unit ?? "kg";

  const handleCreate = async (data) => {
    const result = await createWorkout(data);
    if (!result.error) {
      setWorkouts(newestFirst([result.data, ...workouts]));
      setShowForm(false);
    }
    return result.error;
  };

  const handleUpdate = async (id, data) => {
    const result = await updateWorkout(id, data);
    if (!result.error) {
      setWorkouts(newestFirst(workouts.map((w) => (w.id === id ? result.data : w))));
    }
    return result.error;
  };

  const handleDelete = async (id) => {
    const result = await deleteWorkout(id);
    if (!result.error) {
      setWorkouts(workouts.filter((w) => w.id !== id));
    }
    return result.error;
  };

  const newWorkoutButton = (
    <button type="button" onClick={() => setShowForm(true)} className={buttonPrimary}>
      <Plus aria-hidden="true" className="size-5" />
      New workout
    </button>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] leading-9 font-bold lg:text-[32px] lg:leading-10">Workouts</h1>
        {/* With no workouts, the empty state below has the button instead */}
        {!showForm && workouts.length > 0 && newWorkoutButton}
      </div>

      {showForm && (
        <section className={card}>
          <WorkoutForm title="New workout" onSave={handleCreate} onCancel={() => setShowForm(false)} />
        </section>
      )}

      {workouts.length > 0 ? (
        <ul className={card}>
          {workouts.map((workout) => (
            <WorkoutItem key={workout.id} workout={workout} unit={unit} onUpdate={handleUpdate} onDelete={handleDelete} />
          ))}
        </ul>
      ) : (
        !showForm && (
          <div className="flex flex-col items-center gap-4 px-4 py-12 text-center">
            <Dumbbell aria-hidden="true" className="size-12 text-muted" />
            <h2 className="text-xl font-semibold">No workouts yet</h2>
            <p className="text-sm text-muted">Log your first workout to start tracking your training.</p>
            {newWorkoutButton}
          </div>
        )
      )}
    </div>
  );
}
