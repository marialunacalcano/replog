// Shared Tailwind class strings from DESIGN.md section 5.
// Each variant is a full string: never add a second class for the same property
// (e.g. two text sizes), because Tailwind's CSS order, not ours, decides which wins.

const buttonBase =
  "inline-flex items-center justify-center gap-2 px-4 rounded-xl font-semibold " +
  "transition-colors duration-150 motion-reduce:transition-none " +
  "disabled:opacity-40 disabled:cursor-not-allowed";

const primaryColors = "bg-accent text-background hover:bg-accent-hover active:bg-accent-pressed";

export const buttonPrimary = `${buttonBase} min-h-12 text-sm ${primaryColors}`;

export const buttonPrimaryLarge = `${buttonBase} min-h-[52px] text-base ${primaryColors}`;

export const buttonSecondary = `${buttonBase} min-h-12 text-sm bg-surface border border-input-border text-foreground hover:bg-elevated`;

const iconButtonBase =
  "inline-flex size-12 shrink-0 items-center justify-center rounded-xl text-muted " +
  "transition-colors hover:bg-elevated";

export const iconButton = `${iconButtonBase} hover:text-foreground`;

export const iconButtonDanger = `${iconButtonBase} hover:text-danger`;

const inputBase =
  "w-full min-w-0 px-4 bg-surface border rounded-xl " +
  "text-base font-medium text-foreground placeholder:text-muted " +
  "focus:outline-none focus:ring-2 disabled:opacity-40";

const normalBorder = "border-input-border focus:border-accent focus:ring-accent/20";

export const input = `${inputBase} min-h-[52px] ${normalBorder}`;

export const inputInvalid = `${inputBase} min-h-[52px] border-danger focus:border-danger focus:ring-danger/20`;

export const textarea = `${inputBase} min-h-24 py-3 resize-y ${normalBorder}`;

export const label = "block mb-2 text-sm font-medium";

export const card = "bg-surface border border-border rounded-2xl p-4 lg:p-6 shadow-card";
