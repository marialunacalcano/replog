import { useEffect, useState } from "react";
import CategoryTag from "./CategoryTag.jsx";
import VideoEmbed from "./VideoEmbed.jsx";
import { getExerciseDetail } from "../utilities.jsx";

// The form video modal's content: the video, then "Muscles worked" as tags.
// Both requests start when the modal opens. The muscles are extra: if the detail request
// fails or lists no muscles, that part is simply left out and the video still shows.
export default function FormVideo({ wgerId, exerciseName }) {
  const [muscles, setMuscles] = useState([]);

  useEffect(() => {
    let ignore = false; // a reply after the modal closed is dropped
    const load = async () => {
      const result = await getExerciseDetail(wgerId);
      if (!ignore && result.data) {
        setMuscles(result.data.muscles);
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [wgerId]);

  return (
    <div className="space-y-4">
      <VideoEmbed wgerId={wgerId} exerciseName={exerciseName} />
      {muscles.length > 0 && (
        <section aria-labelledby="muscles-worked" className="space-y-2 border-t border-border pt-4">
          <h3 id="muscles-worked" className="text-base font-semibold">Muscles worked</h3>
          <ul className="flex flex-wrap gap-2">
            {muscles.map((muscle) => (
              <li key={muscle} className="flex"><CategoryTag name={muscle} /></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
