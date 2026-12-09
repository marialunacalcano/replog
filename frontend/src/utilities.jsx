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

// ---------- Workouts ----------

export const getWorkouts = async () => {
  if (!localStorage.getItem("token")) {
    return [];
  }
  try {
    const response = await api.get("workouts/");
    if (response.status === 200) {
      return response.data;
    }
  } catch (error) {
    console.error(getErrorMessage(error));
  }
  return [];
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

// ---------- Dates and numbers ----------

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
