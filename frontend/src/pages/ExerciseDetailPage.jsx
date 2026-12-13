import { Link, useLoaderData, useLocation, useRevalidator } from "react-router-dom";
import { BicepsFlexed, ChevronLeft, Dumbbell } from "lucide-react";
import CategoryTag from "../components/CategoryTag.jsx";
import ErrorState from "../components/ErrorState.jsx";
import LoadingList from "../components/LoadingList.jsx";
import VideoEmbed from "../components/VideoEmbed.jsx";
import { backLinkStyle, buttonSecondary, card, pageHeading } from "../components/styles.js";

export default function ExerciseDetailPage() {
  const { data: exercise, error } = useLoaderData();
  const revalidator = useRevalidator();
  // The page that linked here (the library with its search, or a workout); the library by default
  const { state } = useLocation();
  const backTo = state?.backTo ?? "/exercises";
  const backLabel = state?.backLabel ?? "Exercise library";

  const backLink = (
    <Link to={backTo} className={backLinkStyle}>
      <ChevronLeft aria-hidden="true" className="size-5" />
      {backLabel}
    </Link>
  );

  if (revalidator.state === "loading") {
    return <LoadingList message="Loading exercise…" />;
  }

  // 404: "Exercise not found."  503: "The exercise library is unavailable. Try again later."
  if (error) {
    return (
      <div className="space-y-4">
        {backLink}
        <ErrorState message={error}
          action={<button type="button" onClick={() => revalidator.revalidate()} className={buttonSecondary}>Try again</button>} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {backLink}
      {/* Phone: name, details, video, description. Desktop: video on the left, the rest on the right. */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
        <header className="space-y-2 lg:col-start-2">
          <h1 className={`${pageHeading} break-words`}>{exercise.name}</h1>
          <CategoryTag name={exercise.category} />
        </header>

        <dl className={`${card} space-y-4 lg:col-start-2`}>
          <div className="flex gap-3">
            <BicepsFlexed aria-hidden="true" className="size-6 shrink-0 text-accent" />
            <div>
              <dt className="text-base font-semibold">Muscles worked</dt>
              <dd className="text-sm text-muted">{exercise.muscles.join(", ") || "Not listed"}</dd>
            </div>
          </div>
          <div className="flex gap-3 border-t border-border pt-4">
            <Dumbbell aria-hidden="true" className="size-6 shrink-0 text-accent" />
            <div>
              <dt className="text-base font-semibold">Equipment</dt>
              <dd className="text-sm text-muted">{exercise.equipment.join(", ") || "Not listed"}</dd>
            </div>
          </div>
        </dl>

        <section aria-label="Form video" className="lg:col-start-1 lg:row-span-3 lg:row-start-1">
          <VideoEmbed key={exercise.wger_id} wgerId={exercise.wger_id} exerciseName={exercise.name} />
        </section>

        <section aria-labelledby="about" className={`${card} space-y-2 lg:col-start-2`}>
          <h2 id="about" className="text-xl font-semibold">About this exercise</h2>
          {/* Plain text from the backend (it strips wger's HTML), so React shows it safely */}
          <p className="text-sm whitespace-pre-line text-muted">{exercise.description || "No description available."}</p>
        </section>
      </div>
    </div>
  );
}
