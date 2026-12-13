import axios from "axios";

export const api = axios.create({ baseURL: "/api/v1/" });

// Set the header as soon as the app loads: the router runs the App and page loaders
// at the same time, so getWorkouts can't wait for userConfirmation to set it.
const savedToken = localStorage.getItem("token");
if (savedToken) {
  api.defaults.headers.common["Authorization"] = `Token ${savedToken}`;
}

const saveToken = (token) => {
  localStorage.setItem("token", token);
  api.defaults.headers.common["Authorization"] = `Token ${token}`;
};

const clearToken = () => {
  localStorage.removeItem("token");
  delete api.defaults.headers.common["Authorization"];
};

// Turns DRF errors into one sentence:
// {"detail": "Invalid email or password"} or {"password": ["This password is too short..."]}
const getErrorMessage = (error) => {
  if (!error.response) {
    return "Could not reach the server. Please try again.";
  }
  const data = error.response.data;
  if (!data || typeof data !== "object") {
    return "Something went wrong. Please try again.";
  }
  if (data.detail) {
    return data.detail;
  }
  return Object.values(data).flat().join(" ");
};

const UNEXPECTED = "Unexpected response from the server.";

// ---------- Auth ----------

export const userAuth = async (email, password, create) => {
  const url = create ? "users/create/" : "users/login/";
  const expectedStatus = create ? 201 : 200;
  try {
    const response = await api.post(url, { email, password });
    if (response.status === expectedStatus) {
      saveToken(response.data.token);
      return { data: response.data, error: null };
    }
    return { data: null, error: UNEXPECTED };
  } catch (error) {
    return { data: null, error: getErrorMessage(error) };
  }
};

export const userConfirmation = async () => {
  if (!localStorage.getItem("token")) {
    return null;
  }
  try {
    const response = await api.get("users/");
    if (response.status === 200) {
      return response.data;
    }
  } catch (error) {
    if (error.response?.status === 401) {
      clearToken(); // the saved token is no longer valid
    }
  }
  return null;
};

export const userLogOut = async () => {
  let error = null;
  try {
    const response = await api.post("users/logout/");
    if (response.status !== 204) {
      error = UNEXPECTED;
    }
  } catch (err) {
    error = getErrorMessage(err);
  }
  // Log out on this device even if the server call failed
  clearToken();
  return { data: null, error };
};

// Changes only the fields sent. A new password gives a new token (the old one stops working),
// so the token from the response is always saved.
export const updateUser = async (changes) => {
  try {
    const response = await api.patch("users/", changes);
    if (response.status === 200) {
      saveToken(response.data.token);
      return { data: response.data, error: null };
    }
    return { data: null, error: UNEXPECTED };
  } catch (error) {
    return { data: null, error: getErrorMessage(error) };
  }
};

// ---------- Dashboard ----------

// Loader for /dashboard. "Today" is the user's local date, so the week and month match their calendar.
export const getDashboard = async () => {
  if (!localStorage.getItem("token")) {
    return null;
  }
  try {
    const response = await api.get("dashboard/", { params: { today: todayLocal() } });
    if (response.status === 200) {
      const dashboard = response.data;
      // The summary has no sets, and Repeat needs to know if there are any
      if (dashboard.last_workout) {
        dashboard.last_workout.set_count = await getSetCount(dashboard.last_workout.id);
      }
      return dashboard;
    }
  } catch (error) {
    console.error(getErrorMessage(error));
  }
  return null;
};

// ---------- Workouts ----------

// Loader for /workouts. Returns the list ([] when there are none) or null when the request failed.
// The optional ?date=YYYY-MM-DD in the page URL is passed on to the API.
export const getWorkouts = async ({ request }) => {
  if (!localStorage.getItem("token")) {
    return [];
  }
  const date = new URL(request.url).searchParams.get("date");
  try {
    const response = await api.get("workouts/", { params: date ? { date } : {} });
    if (response.status === 200) {
      return response.data;
    }
  } catch (error) {
    console.error(getErrorMessage(error));
  }
  return null;
};

// Loader for /workouts/:id. Returns the workout, or null if it's missing, not ours, or the request failed.
export const getWorkout = async ({ params }) => {
  try {
    const response = await api.get(`workouts/${params.id}/`);
    if (response.status === 200) {
      return response.data;
    }
  } catch (error) {
    console.error(getErrorMessage(error));
  }
  return null;
};

// Number of sets in one workout; 0 if the request fails (so Repeat stays hidden)
const getSetCount = async (workoutId) => {
  try {
    const response = await api.get(`workouts/${workoutId}/sets/`);
    if (response.status === 200) {
      return response.data.length;
    }
  } catch (error) {
    console.error(getErrorMessage(error));
  }
  return 0;
};

// Each name once with its latest workout, plus set_count from the full list
// (workouts/my/ has no sets, and Repeat needs to know if there are any)
export const getMyWorkouts = async () => {
  try {
    const [myResponse, allResponse] = await Promise.all([api.get("workouts/my/"), api.get("workouts/")]);
    if (myResponse.status === 200 && allResponse.status === 200) {
      const setCounts = new Map(allResponse.data.map((workout) => [workout.id, workout.sets.length]));
      const data = myResponse.data.map((workout) => ({ ...workout, set_count: setCounts.get(workout.id) ?? 0 }));
      return { data, error: null };
    }
    return { data: null, error: UNEXPECTED };
  } catch (error) {
    return { data: null, error: getErrorMessage(error) };
  }
};

export const createWorkout = async (workout) => {
  try {
    const response = await api.post("workouts/", workout);
    if (response.status === 201) {
      return { data: response.data, error: null };
    }
    return { data: null, error: UNEXPECTED };
  } catch (error) {
    return { data: null, error: getErrorMessage(error) };
  }
};

export const updateWorkout = async (id, workout) => {
  try {
    const response = await api.patch(`workouts/${id}/`, workout);
    if (response.status === 200) {
      return { data: response.data, error: null };
    }
    return { data: null, error: UNEXPECTED };
  } catch (error) {
    return { data: null, error: getErrorMessage(error) };
  }
};

export const deleteWorkout = async (id) => {
  try {
    const response = await api.delete(`workouts/${id}/`);
    if (response.status === 204) {
      return { data: null, error: null };
    }
    return { data: null, error: UNEXPECTED };
  } catch (error) {
    return { data: null, error: getErrorMessage(error) };
  }
};

// The copy is dated today on the user's device, not the server's UTC date
export const repeatWorkout = async (id) => {
  try {
    const response = await api.post(`workouts/${id}/repeat/`, { date: todayLocal() });
    if (response.status === 201) {
      return { data: response.data, error: null };
    }
    return { data: null, error: UNEXPECTED };
  } catch (error) {
    return { data: null, error: getErrorMessage(error) };
  }
};

// ---------- Sets ----------

export const createSet = async (workoutId, set) => {
  try {
    const response = await api.post(`workouts/${workoutId}/sets/`, set);
    if (response.status === 201) {
      return { data: response.data, error: null };
    }
    return { data: null, error: UNEXPECTED };
  } catch (error) {
    return { data: null, error: getErrorMessage(error) };
  }
};

export const updateSet = async (workoutId, setId, changes) => {
  try {
    const response = await api.patch(`workouts/${workoutId}/sets/${setId}/`, changes);
    if (response.status === 200) {
      return { data: response.data, error: null };
    }
    return { data: null, error: UNEXPECTED };
  } catch (error) {
    return { data: null, error: getErrorMessage(error) };
  }
};

export const deleteSet = async (workoutId, setId) => {
  try {
    const response = await api.delete(`workouts/${workoutId}/sets/${setId}/`);
    if (response.status === 204) {
      return { data: null, error: null };
    }
    return { data: null, error: UNEXPECTED };
  } catch (error) {
    return { data: null, error: getErrorMessage(error) };
  }
};

// ---------- Exercises (wger library + YouTube, through our backend) ----------

const EXERCISE_PARAMS = ["search", "category", "muscle", "equipment"];

// The search and filters in a page URL -> { search: "curl", category: "8" } (empty ones left out)
const exerciseQuery = (searchParams) => {
  const query = {};
  for (const key of EXERCISE_PARAMS) {
    const value = searchParams.get(key)?.trim();
    if (value) {
      query[key] = value;
    }
  }
  return query;
};

export const searchExercises = async (query) => {
  try {
    const response = await api.get("exercises/", { params: query });
    if (response.status === 200) {
      return { data: response.data, error: null };
    }
    return { data: null, error: UNEXPECTED };
  } catch (error) {
    return { data: null, error: getErrorMessage(error) };
  }
};

const getExerciseFilters = async () => {
  try {
    const response = await api.get("exercises/filters/");
    if (response.status === 200) {
      return { data: response.data, error: null };
    }
    return { data: null, error: UNEXPECTED };
  } catch (error) {
    return { data: null, error: getErrorMessage(error) };
  }
};

// Loader for /exercises. Always loads the filter menus; loads exercises only when
// the URL has a search or a filter (exercises stays null until then).
export const getExercises = async ({ request }) => {
  const query = exerciseQuery(new URL(request.url).searchParams);
  if (!localStorage.getItem("token")) {
    return { query, filters: null, exercises: null, error: null };
  }
  const hasQuery = Object.keys(query).length > 0;
  const [filters, exercises] = await Promise.all([
    getExerciseFilters(),
    hasQuery ? searchExercises(query) : { data: null, error: null },
  ]);
  return { query, filters: filters.data, exercises: exercises.data, error: filters.error || exercises.error };
};

// Loader for /exercises/:id. Returns { data, error } so the page can tell
// "not found" (404) from "the library is down" (503) by the message.
export const getExercise = ({ params }) => getExerciseDetail(params.id);

// One exercise as { data, error }; also used by the form video modal for "Muscles worked"
export const getExerciseDetail = async (wgerId) => {
  try {
    const response = await api.get(`exercises/${wgerId}/`);
    if (response.status === 200) {
      return { data: response.data, error: null };
    }
    return { data: null, error: UNEXPECTED };
  } catch (error) {
    return { data: null, error: getErrorMessage(error) };
  }
};

// { data: {video_id, title, channel} } when there is a video,
// { data: null, error: null } when there is none (404), or an error (503: YouTube is down).
export const getExerciseVideo = async (wgerId) => {
  try {
    const response = await api.get(`exercises/${wgerId}/video/`);
    if (response.status === 200) {
      return { data: response.data, error: null };
    }
    return { data: null, error: UNEXPECTED };
  } catch (error) {
    if (error.response?.status === 404) {
      return { data: null, error: null };
    }
    return { data: null, error: getErrorMessage(error) };
  }
};

// ---------- Dates and numbers ----------

// US-10: only a workout dated before today (on the user's device) with at least one set can be repeated.
// YYYY-MM-DD strings sort like dates, so < compares them correctly.
export const canRepeat = (date, setCount) => date < todayLocal() && setCount > 0;

// Today's date on the user's device as YYYY-MM-DD (the server's default is UTC)
export const todayLocal = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

// "2026-12-08" -> "Dec 8, 2026". Built from its parts so the day can't shift with the time zone.
export const formatDate = (isoDate) => {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

// "4250.00" or 4250 -> "4,250"
export const formatWeight = (value) =>
  Number(value).toLocaleString("en-US", { maximumFractionDigits: 1 });

// Same rule as the backend's total_weight: reps x weight of completed sets,
// each converted to `unit`, rounded half up to 1 decimal.
const LB_PER_KG = 2.20462;

export const calculateTotal = (sets, unit) => {
  let total = 0;
  for (const set of sets) {
    if (!set.completed) {
      continue;
    }
    let weight = set.reps * Number(set.weight);
    if (set.unit === "kg" && unit === "lb") {
      weight = weight * LB_PER_KG;
    } else if (set.unit === "lb" && unit === "kg") {
      weight = weight / LB_PER_KG;
    }
    total += weight;
  }
  // The small nudge stops values like 12.25 (stored as 12.2499999...) rounding down
  return Math.round(total * 10 + 1e-9) / 10;
};
