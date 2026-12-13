import { createBrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import LoadingList from "./components/LoadingList.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import WorkoutDetailPage from "./pages/WorkoutDetailPage.jsx";
import WorkoutsPage from "./pages/WorkoutsPage.jsx";
import { getWorkout, getWorkouts, userConfirmation } from "./utilities.jsx";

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
      { path: "workouts", element: <WorkoutsPage />, loader: getWorkouts, shouldRevalidate: workoutsShouldRevalidate },
      { path: "workouts/:id", element: <WorkoutDetailPage />, loader: getWorkout },
    ],
  },
]);

export default router;
