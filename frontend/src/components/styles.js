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

const inputBase =
  "w-full min-w-0 bg-surface border rounded-xl " +
  "text-base font-medium text-foreground placeholder:text-muted " +
  "focus:outline-none focus:ring-2 disabled:opacity-40";

const normalBorder = "border-input-border focus:border-accent focus:ring-accent/20";

export const input = `${inputBase} px-4 min-h-[52px] ${normalBorder}`;

export const inputInvalid = `${inputBase} px-4 min-h-[52px] border-danger focus:border-danger focus:ring-danger/20`;

export const textarea = `${inputBase} px-4 min-h-24 py-3 resize-y ${normalBorder}`;

// Room for a leading icon (search) and a trailing button (clear, show password)
export const inputWithIcons = `${inputBase} pl-12 pr-12 min-h-[52px] ${normalBorder}`;

export const inputWithButton = `${inputBase} pl-4 pr-12 min-h-[52px] ${normalBorder}`;

export const inputWithLeadingIcon = `${inputBase} pl-12 pr-4 min-h-[52px] ${normalBorder}`;

export const label = "block mb-2 text-sm font-medium";

export const card = "bg-surface border border-border rounded-2xl p-4 lg:p-6 shadow-card";

export const buttonDanger = `${buttonBase} min-h-12 text-sm bg-danger text-background hover:bg-danger-hover`;

// Outlined red, for Delete next to other actions (the filled red one is for the confirm dialog)
export const buttonDangerOutline = `${buttonBase} min-h-12 text-sm border border-danger text-danger hover:bg-danger/10`;

// Lime outline, for "+ Add set"
export const buttonAccentOutline = `${buttonBase} min-h-12 text-sm border border-accent text-accent hover:bg-accent/10`;

// Tabs (History / My workouts, Log in / Register)
export const tabList = "flex gap-1 p-1 bg-surface border border-border rounded-xl";

const tabBase = "flex-1 min-h-12 px-3 rounded-lg text-sm font-semibold";

export const tabActive = `${tabBase} bg-accent text-background`;

export const tabInactive = `${tabBase} text-muted hover:text-foreground`;

// Reps and weight fields in a set row
export const numberInput =
  "min-w-0 w-full h-12 px-2 bg-background border border-input-border rounded-lg " +
  "text-xl font-semibold text-center tabular-nums text-foreground " +
  "focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export const skeleton = "rounded-xl bg-elevated animate-pulse motion-reduce:animate-none";

export const pageHeading = "text-[28px] leading-9 font-bold lg:text-[32px] lg:leading-10";

// A card whose rows run edge to edge (lists); the rows add their own padding
export const cardFlush = "bg-surface border border-border rounded-2xl shadow-card overflow-hidden";

// Filter dropdowns (16px text so phones don't zoom in)
export const select =
  "w-full min-w-0 min-h-12 px-3 bg-surface border border-input-border rounded-xl " +
  "text-base text-foreground focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

// Small text link with an icon ("See all", "Form video", back links)
export const textLink = "inline-flex min-h-12 items-center gap-1 text-sm font-semibold text-accent hover:underline";

export const backLinkStyle = "inline-flex min-h-12 items-center gap-1 text-sm font-semibold text-muted hover:text-foreground";
