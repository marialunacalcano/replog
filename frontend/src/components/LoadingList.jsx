import { LoaderCircle } from "lucide-react";
import { skeleton } from "./styles.js";

// Skeleton rows with the same height as the real ones, plus a message screen readers announce.
export default function LoadingList({ message = "Loading…", rows = 4 }) {
  return (
    <div aria-busy="true" className="space-y-3">
      <p role="status" className="flex items-center justify-center gap-2 py-2 text-sm font-semibold">
        <LoaderCircle aria-hidden="true" className="size-5 animate-spin text-accent motion-reduce:animate-none" />
        {message}
      </p>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4">
          <div className={`${skeleton} size-10 shrink-0`} />
          <div className="flex-1 space-y-2">
            <div className={`${skeleton} h-3 w-2/3`} />
            <div className={`${skeleton} h-3 w-1/3`} />
          </div>
        </div>
      ))}
    </div>
  );
}
