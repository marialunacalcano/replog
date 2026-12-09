import { CircleAlert } from "lucide-react";

export default function ErrorMessage({ id, message }) {
  if (!message) {
    return null;
  }
  return (
    <p id={id} role="alert" className="mt-1 flex items-start gap-2 text-sm text-danger">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {message}
    </p>
  );
}
