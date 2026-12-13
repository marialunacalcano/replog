// A dashboard number: label on top, big value, optional unit. `icon` is a lucide component.
export default function StatCard({ icon: Icon, label, value, unit, className = "" }) {
  return (
    <div className={`flex flex-col gap-2 rounded-2xl border border-border bg-surface p-4 shadow-card lg:p-6 ${className}`}>
      <p className="flex items-center gap-2 text-sm text-muted">
        <Icon aria-hidden="true" className="size-5 shrink-0 text-accent" />
        {label}
      </p>
      <p className="text-[32px] leading-10 font-bold tabular-nums break-words lg:text-[40px] lg:leading-[44px]">
        {value}
        {unit && <span className="ml-1 text-base font-semibold text-muted">{unit}</span>}
      </p>
    </div>
  );
}
