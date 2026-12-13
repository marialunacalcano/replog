import { useEffect, useRef, useState } from "react";
import { CircleAlert, CirclePlay } from "lucide-react";
import { buttonSecondary, skeleton } from "./styles.js";
import { getExerciseVideo } from "../utilities.jsx";

const videoBox = "aspect-video w-full overflow-hidden rounded-xl bg-surface";
const messageBox = `${videoBox} flex flex-col items-center justify-center gap-3 border border-border p-4 text-center`;

// YouTube's IFrame Player API script, loaded once and only when a video is shown.
// It tells us when YouTube refuses to play a video in the embed (onError).
let youTubeApi = null;
const loadYouTubeApi = () => {
  if (!youTubeApi) {
    youTubeApi = new Promise((resolve, reject) => {
      window.onYouTubeIframeAPIReady = () => resolve(window.YT);
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.onerror = () => {
        youTubeApi = null; // try again next time
        reject(new Error("YouTube player API did not load"));
      };
      document.head.append(script);
    });
  }
  return youTubeApi;
};

// playsinline=1: plays inside the page on iPhone instead of full screen; rel=0: related videos only from
// the same channel; enablejsapi=1 + origin: lets the IFrame Player API listen to this player.
const embedUrl = (videoId) => {
  const params = new URLSearchParams({ playsinline: "1", rel: "0", enablejsapi: "1", origin: window.location.origin });
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${params}`;
};

// The form video for one exercise, loaded after the page shows so a slow YouTube search never blocks it.
// Four states: loading, playing (youtube-nocookie.com embed), no video (404, or YouTube won't play it
// in an embed) and error (503).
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
        <Player videoId={video.video_id} title={video.title || `${exerciseName} form video`} onUnavailable={() => setStatus("none")} />
      </div>
      <figcaption>
        <p className="text-base font-semibold break-words">{video.title}</p>
        {video.channel && <p className="text-sm text-muted">Video by {video.channel}</p>}
      </figcaption>
    </figure>
  );
}

// The embed itself. Errors 100 (removed or private), 101 / 150 (owner blocks embedding) and the others
// all end in YouTube's "Video unavailable" screen with a link out, so any error shows "No video found" instead.
function Player({ videoId, title, onUnavailable }) {
  const iframeRef = useRef(null);
  const onUnavailableRef = useRef(onUnavailable);

  useEffect(() => {
    onUnavailableRef.current = onUnavailable;
  });

  useEffect(() => {
    let ignore = false;
    loadYouTubeApi()
      .then((YT) => {
        if (!ignore && iframeRef.current) {
          // The player isn't destroyed on unmount: destroy() would remove the iframe React owns
          new YT.Player(iframeRef.current, {
            events: { onError: () => !ignore && onUnavailableRef.current() },
          });
        }
      })
      .catch(() => {}); // without the API the plain embed still plays
    return () => {
      ignore = true;
    };
  }, [videoId]);

  return (
    <iframe ref={iframeRef} className="size-full" src={embedUrl(videoId)} title={title}
      allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
  );
}
