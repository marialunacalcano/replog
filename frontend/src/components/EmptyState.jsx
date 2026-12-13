// Friendly message when a list has nothing in it. `icon` is a lucide component; `action` is optional.
export default function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-12 text-center">
      <Icon aria-hidden="true" className="size-12 text-muted" />
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="max-w-sm text-sm text-muted">{message}</p>
      {action}
    </div>
  );
}
