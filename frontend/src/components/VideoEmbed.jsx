import { useEffect, useState } from "react";
import { CircleAlert, CirclePlay } from "lucide-react";
import { buttonSecondary, skeleton } from "./styles.js";
import { getExerciseVideo } from "../utilities.jsx";

const videoBox = "aspect-video w-full overflow-hidden rounded-xl bg-surface";
const messageBox = `${videoBox} flex flex-col items-center justify-center gap-3 border border-border p-4 text-center`;

// The form video for one exercise, loaded after the page shows so a slow YouTube search never blocks it.
// Four states: loading, playing (youtube-nocookie.com embed), no video (404) and error (503).
export default function VideoEmbed({ wgerId, exerciseName }) {
  const [video, setVideo] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [reloads, setReloads] = useState(0);

  useEffect(() => {
    let ignore = false; // a reply for a page we already left is dropped
    const load = async () => {
      const result = await getExerciseVideo(wgerId);
      if (ignore) {
        return;
      }
      if (result.error) {
        setError(result.error);
        setStatus("error");
      } else if (result.data) {
        setVideo(result.data);
        setStatus("ready");
      } else {
        setStatus("none");
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [wgerId, reloads]);

  const retry = () => {
    setStatus("loading");
    setReloads(reloads + 1);
  };

  if (status === "loading") {
    return (
      <div aria-busy="true" className="space-y-3">
        <div className={`${skeleton} aspect-video w-full`} />
        <p role="status" className="text-sm text-muted">Loading form video…</p>
      </div>
    );
  }

  if (status === "none") {
    return (
      <div className={messageBox}>
        <CirclePlay aria-hidden="true" className="size-12 text-muted" />
        <p className="text-base font-semibold">No video found for this exercise</p>
        <p className="text-sm text-muted">We couldn't find a YouTube video for this exercise at this time.</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div role="alert" className={messageBox}>
        <CircleAlert aria-hidden="true" className="size-12 text-danger" />
        <p className="text-base font-semibold">The form video can't be shown right now</p>
        <p className="text-sm text-muted">{error}</p>
        <button type="button" onClick={retry} className={buttonSecondary}>Try again</button>
      </div>
    );
  }

  return (
    <figure className="space-y-3">
      <div className={videoBox}>
        <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.video_id)}`}
          title={video.title || `${exerciseName} form video`}
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
      </div>
      <figcaption>
        <p className="text-base font-semibold break-words">{video.title}</p>
        {video.channel && <p className="text-sm text-muted">Video by {video.channel}</p>}
      </figcaption>
    </figure>
  );
}
