import { useState } from "react";
import { useLoaderData, useLocation, useNavigation, useRevalidator, useSearchParams } from "react-router-dom";
import { Search, SearchX, X } from "lucide-react";
import EmptyState from "../components/EmptyState.jsx";
import ErrorState from "../components/ErrorState.jsx";
import ExerciseCard from "../components/ExerciseCard.jsx";
import LoadingList from "../components/LoadingList.jsx";
import {
  buttonPrimary, buttonPrimaryLarge, buttonSecondary, iconButton, inputWithIcons, label, pageHeading, select,
} from "../components/styles.js";

// [URL key, label, key in the filters response]
const FILTERS = [
  ["category", "Category", "categories"],
  ["muscle", "Muscle", "muscles"],
  ["equipment", "Equipment", "equipment"],
];

export default function ExercisesPage() {
  // The loader re-runs when the URL changes, so the results always come straight from it
  const { query, filters, exercises, error } = useLoaderData();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigation = useNavigation();
  const revalidator = useRevalidator();

  const loading =
    (navigation.state === "loading" && navigation.location.pathname === "/exercises") ||
    revalidator.state === "loading";
  // The URL only updates once the loader finishes, so show the filters being loaded meanwhile
  const shownParams =
    loading && navigation.location ? new URLSearchParams(navigation.location.search) : searchParams;
  const hasQuery = Object.keys(query).length > 0;

  // Change one value in the URL and keep the others (each search is a history entry, so Back works)
  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  };

  const clearAll = () => setSearchParams({});

  const renderResults = () => {
    if (loading) {
      return <LoadingList message="Loading exercises…" />;
    }
    if (error) {
      return (
        <ErrorState message={error}
          action={<button type="button" onClick={() => revalidator.revalidate()} className={buttonSecondary}>Try again</button>} />
      );
    }
    if (!hasQuery) {
      return (
        <EmptyState icon={Search} title="Find an exercise"
          message="Search by name, or pick a category, muscle or equipment to see exercises." />
      );
    }
    if (exercises.length === 0) {
      return (
        <EmptyState icon={SearchX} title="No exercises found"
          message={query.search
            ? `We couldn't find any exercises that match "${query.search}".`
            : "We couldn't find any exercises with these filters."}
          action={<button type="button" onClick={clearAll} className={buttonPrimary}>Clear filters</button>} />
      );
    }
    return (
      <>
        <p role="status" className="text-sm text-muted">
          {exercises.length} {exercises.length === 1 ? "exercise" : "exercises"}
        </p>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {exercises.map((exercise) => (
            <ExerciseCard key={exercise.wger_id} exercise={exercise} backTo={location.pathname + location.search} />
          ))}
        </ul>
      </>
    );
  };

  return (
    <div className="space-y-6">
      <h1 className={pageHeading}>Exercise library</h1>

      {/* A new key after each search starts the box with the URL's text (also after Back) */}
      <SearchForm key={query.search ?? ""} initialText={query.search ?? ""} onSearch={(text) => setParam("search", text)} />

      {filters && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {FILTERS.map(([key, title, listKey]) => (
            <div key={key}>
              <label htmlFor={`filter-${key}`} className={label}>{title}</label>
              <select id={`filter-${key}`} value={shownParams.get(key) ?? ""} onChange={(e) => setParam(key, e.target.value)}
                className={select}>
                <option value="">All</option>
                {filters[listKey].map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </div>
          ))}
        </div>
      )}

      {hasQuery && (
        <button type="button" onClick={clearAll} className={buttonSecondary}>
          <X aria-hidden="true" className="size-5" />
          Clear filters
        </button>
      )}

      <section aria-label="Exercises" className="space-y-4">{renderResults()}</section>
    </div>
  );
}

// Search box + Search button inside a form, so Enter or a tap on the button runs the search
function SearchForm({ initialText, onSearch }) {
  const [text, setText] = useState(initialText);

  const handleSubmit = (event) => {
    event.preventDefault();
    onSearch(text.trim());
  };

  const handleClear = () => {
    setText("");
    onSearch("");
  };

  return (
    <form role="search" onSubmit={handleSubmit} className="flex gap-2">
      <div className="relative min-w-0 flex-1">
        <label htmlFor="exercise-search" className="sr-only">Search exercises</label>
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
        <input id="exercise-search" type="search" placeholder="Search exercises…" maxLength={100}
          value={text} onChange={(e) => setText(e.target.value)}
          className={`${inputWithIcons} [&::-webkit-search-cancel-button]:hidden`} />
        {text && (
          <button type="button" onClick={handleClear} aria-label="Clear search"
            className={`${iconButton} absolute top-1/2 right-0.5 -translate-y-1/2`}>
            <X aria-hidden="true" className="size-5" />
          </button>
        )}
      </div>
      <button type="submit" className={buttonPrimaryLarge}>
        <Search aria-hidden="true" className="size-5" />
        <span className="sr-only sm:not-sr-only">Search</span>
      </button>
    </form>
  );
}
