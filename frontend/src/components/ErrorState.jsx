import { CircleAlert } from "lucide-react";

// Shown when a page or list could not be loaded. `action` is a retry button or a link.
export default function ErrorState({ message, action }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 px-4 py-12 text-center">
      <CircleAlert aria-hidden="true" className="size-12 text-danger" />
      <h2 className="text-xl font-semibold">Something went wrong</h2>
      <p className="max-w-sm text-sm text-muted">{message}</p>
      {action}
    </div>
  );
}
