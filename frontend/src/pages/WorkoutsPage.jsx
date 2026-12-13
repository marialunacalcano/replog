import { useEffect, useState } from "react";
import { useLoaderData, useNavigate, useNavigation, useRevalidator, useSearchParams } from "react-router-dom";
import { CalendarSearch, ClipboardList, Plus, X } from "lucide-react";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import ErrorState from "../components/ErrorState.jsx";
import LoadingList from "../components/LoadingList.jsx";
import Modal from "../components/Modal.jsx";
import MyWorkoutItem from "../components/MyWorkoutItem.jsx";
import WorkoutForm from "../components/WorkoutForm.jsx";
import WorkoutItem from "../components/WorkoutItem.jsx";
import {
  buttonPrimary, buttonSecondary, cardFlush, iconButton, input, label, pageHeading, tabActive, tabInactive, tabList,
} from "../components/styles.js";
import { createWorkout, getMyWorkouts, repeatWorkout } from "../utilities.jsx";

export default function WorkoutsPage() {
  // The loader re-runs when ?date= changes, so the list always comes straight from it
  const workouts = useLoaderData();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [showForm, setShowForm] = useState(false);
  const [myWorkouts, setMyWorkouts] = useState(null);
  const [myError, setMyError] = useState("");
  const [repeatingId, setRepeatingId] = useState(null);
  const [repeatError, setRepeatError] = useState("");

  const listLoading =
    (navigation.state === "loading" && navigation.location.pathname === "/workouts") ||
    revalidator.state === "loading";
  // The URL only updates once the loader finishes, so show the date being loaded meanwhile
  const shownParams =
    listLoading && navigation.location ? new URLSearchParams(navigation.location.search) : searchParams;
  // My workouts is the default tab (no ?tab=); History is ?tab=history
  const tab = shownParams.get("tab") === "history" ? "history" : "my";
  const date = shownParams.get("date") ?? "";

  // Change one value in the URL (?tab=, ?date=) and keep the others
  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next, { replace: true });
  };

  // My workouts is fetched each time its tab opens (and on "Try again"), so it is never out of date
  const [myReloads, setMyReloads] = useState(0);

  useEffect(() => {
    if (tab !== "my") {
      return;
    }
    let ignore = false; // a reply that arrives after the tab is closed is dropped
    const load = async () => {
      const result = await getMyWorkouts();
      if (ignore) {
        return;
      }
      if (result.error) {
        setMyError(result.error);
      } else {
        setMyWorkouts(result.data);
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [tab, myReloads]);

  // Clear the old list first so the loading state shows
  const reloadMyWorkouts = () => {
    setMyWorkouts(null);
    setMyError("");
    setMyReloads(myReloads + 1);
  };

  const openTab = (name) => {
    if (name === "my") {
      setMyWorkouts(null);
      setMyError("");
    }
    setParam("tab", name === "history" ? "history" : "");
  };

  const handleCreate = async (data) => {
    const result = await createWorkout(data);
    if (!result.error) {
      navigate(`/workouts/${result.data.id}`);
    }
    return result.error;
  };

  const handleRepeat = async (id) => {
    setRepeatingId(id);
    setRepeatError("");
    const result = await repeatWorkout(id);
    if (result.error) {
      setRepeatError(result.error);
      setRepeatingId(null);
    } else {
      navigate(`/workouts/${result.data.id}`);
    }
  };

  const newWorkoutButton = (
    <button type="button" onClick={() => setShowForm(true)} className={buttonPrimary}>
      <Plus aria-hidden="true" className="size-5" />
      New workout
    </button>
  );

  const renderHistory = () => {
    if (listLoading) {
      return <LoadingList message="Loading workouts…" />;
    }
    if (workouts === null) {
      return (
        <ErrorState message="We couldn't load your workouts."
          action={<button type="button" onClick={() => revalidator.revalidate()} className={buttonSecondary}>Try again</button>} />
      );
    }
    if (workouts.length === 0 && date) {
      return (
        <EmptyState icon={CalendarSearch} title="No workouts on this date"
          message="Pick another date or clear the filter to see all your workouts."
          action={<button type="button" onClick={() => setParam("date", "")} className={buttonSecondary}>Clear filter</button>} />
      );
    }
    if (workouts.length === 0) {
      return (
        <EmptyState icon={ClipboardList} title="No workouts yet"
          message="Your workout history will appear here. Start a workout from My workouts."
          action={<button type="button" onClick={() => openTab("my")} className={buttonSecondary}>Go to My workouts</button>} />
      );
    }
    return (
      <div className={cardFlush}>
        <div className="hidden grid-cols-[40px_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_24px] gap-3 border-b border-border px-6 py-3 text-xs font-medium uppercase text-muted lg:grid">
          <span className="col-span-2">Workout</span>
          <span>Date</span>
          <span className="text-right">Total weight</span>
        </div>
        <ul>
          {workouts.map((workout) => <WorkoutItem key={workout.id} workout={workout} />)}
        </ul>
      </div>
    );
  };

  const renderMyWorkouts = () => {
    if (myError) {
      return (
        <ErrorState message={myError}
          action={<button type="button" onClick={reloadMyWorkouts} className={buttonSecondary}>Try again</button>} />
      );
    }
    if (myWorkouts === null) {
      return <LoadingList message="Loading your workouts…" />;
    }
    if (myWorkouts.length === 0) {
      return (
        <EmptyState icon={ClipboardList} title="No workouts yet"
          message="Each workout you log shows up here once, ready to repeat."
          action={newWorkoutButton} />
      );
    }
    return (
      <>
        <ErrorMessage message={repeatError} />
        <ul className={cardFlush}>
          {myWorkouts.map((workout) => (
            <MyWorkoutItem key={workout.id} workout={workout} repeating={repeatingId === workout.id}
              onRepeat={handleRepeat} />
          ))}
        </ul>
      </>
    );
  };

  return (
    <div className="space-y-6">
      <h1 className={pageHeading}>Workouts</h1>

      <div role="tablist" aria-label="Workout lists" className={`${tabList} w-full lg:max-w-sm`}>
        <button type="button" role="tab" id="tab-history" aria-controls="panel-history" aria-selected={tab === "history"}
          onClick={() => openTab("history")} className={tab === "history" ? tabActive : tabInactive}>
          History
        </button>
        <button type="button" role="tab" id="tab-my" aria-controls="panel-my" aria-selected={tab === "my"}
          onClick={() => openTab("my")} className={tab === "my" ? tabActive : tabInactive}>
          My workouts
        </button>
      </div>

      {tab === "history" ? (
        <section id="panel-history" role="tabpanel" aria-labelledby="tab-history" className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-full sm:w-64">
              <label htmlFor="date-filter" className={label}>Filter by date</label>
              <div className="flex items-center gap-1">
                <input id="date-filter" type="date" value={date} onChange={(e) => setParam("date", e.target.value)}
                  className={input} />
                {date && (
                  <button type="button" onClick={() => setParam("date", "")} aria-label="Clear date filter" className={iconButton}>
                    <X aria-hidden="true" className="size-5" />
                  </button>
                )}
              </div>
            </div>
          </div>
          {renderHistory()}
        </section>
      ) : (
        <section id="panel-my" role="tabpanel" aria-labelledby="tab-my" className="space-y-4">
          {/* The empty state has its own New workout button, so this one hides there */}
          {myWorkouts?.length !== 0 && (
            <button type="button" onClick={() => setShowForm(true)} className={`${buttonPrimary} w-full sm:w-auto`}>
              <Plus aria-hidden="true" className="size-5" />
              New workout
            </button>
          )}
          {renderMyWorkouts()}
        </section>
      )}

      {showForm && (
        <Modal title="New workout" onClose={() => setShowForm(false)}>
          <WorkoutForm onSave={handleCreate} onCancel={() => setShowForm(false)} />
        </Modal>
      )}
    </div>
  );
}
