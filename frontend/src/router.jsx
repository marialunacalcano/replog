import { createBrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import WorkoutsPage from "./pages/WorkoutsPage.jsx";
import { getWorkouts, userConfirmation } from "./utilities.jsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    loader: userConfirmation,
    // Shown while the first loaders run on page load
    hydrateFallbackElement: <p role="status" className="p-6 text-center text-muted">Loading…</p>,
    children: [
      { index: true, element: <AuthPage /> },
      { path: "workouts", element: <WorkoutsPage />, loader: getWorkouts },
    ],
  },
]);

export default router;
