import { createBrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import LoadingList from "./components/LoadingList.jsx";
import AccountPage from "./pages/AccountPage.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import ExerciseDetailPage from "./pages/ExerciseDetailPage.jsx";
import ExercisesPage from "./pages/ExercisesPage.jsx";
import WorkoutDetailPage from "./pages/WorkoutDetailPage.jsx";
import WorkoutsPage from "./pages/WorkoutsPage.jsx";
import { getDashboard, getExercise, getExercises, getWorkout, getWorkouts, userConfirmation } from "./utilities.jsx";

// Switching tabs (?tab=) shouldn't fetch the list again; changing ?date= or "Try again" should
const workoutsShouldRevalidate = ({ currentUrl, nextUrl, defaultShouldRevalidate }) => {
  const onlyTabChanged =
    currentUrl.href !== nextUrl.href &&
    currentUrl.pathname === nextUrl.pathname &&
    currentUrl.searchParams.get("date") === nextUrl.searchParams.get("date");
  return onlyTabChanged ? false : defaultShouldRevalidate;
};

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    loader: userConfirmation,
    // The user is checked once on page load; after that App keeps it in state
    shouldRevalidate: () => false,
    // Shown while the first loaders run on page load
    hydrateFallbackElement: (
      <div className="mx-auto w-full max-w-5xl px-4 py-6 lg:px-8"><LoadingList /></div>
    ),
    children: [
      { index: true, element: <AuthPage /> },
      { path: "dashboard", element: <DashboardPage />, loader: getDashboard },
      { path: "workouts", element: <WorkoutsPage />, loader: getWorkouts, shouldRevalidate: workoutsShouldRevalidate },
      { path: "workouts/:id", element: <WorkoutDetailPage />, loader: getWorkout },
      // Re-runs when the search or a filter in the URL changes
      { path: "exercises", element: <ExercisesPage />, loader: getExercises },
      { path: "exercises/:id", element: <ExerciseDetailPage />, loader: getExercise },
      { path: "account", element: <AccountPage /> },
    ],
  },
]);

export default router;
