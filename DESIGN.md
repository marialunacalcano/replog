# RepLog — Design System

**Version:** 1.0  
**Tagline:** Log it. Repeat it. Beat it.  
**Stack:** React, Tailwind CSS v4, Inter Variable, Lucide React

## 1. Product and design principles

RepLog is a mobile-first strength-training journal. Users log dated workouts, record sets, view exercise form videos, repeat previous workouts and review progress. Prioritize fast entry, readable numbers, large touch targets and consistent standard components. Dark mode is the default. Reference viewports: 390px mobile and 1440px desktop.

Scope excludes social feeds, meals, workout plans, body measurements, calories, bookmarks, notifications, account deletion and social login. The eight-week volume chart is stretch only. Mockup data and video credits are illustrative, not production data.

## 2. Design tokens

| Token | Hex | Tailwind utility | Purpose |
|---|---|---|---|
| background | #0D0F12 | bg-background | Page |
| surface | #191D23 | bg-surface | Cards and fields |
| elevated | #22272E | bg-elevated | Hover/elevated surfaces |
| foreground | #F8FAFC | text-foreground | Main text |
| muted | #9CA3AF | text-muted | Secondary text |
| accent | #B5F23D | bg-accent / text-accent | Electric Lime actions |
| accent-hover | #C4F568 | hover:bg-accent-hover | Hover |
| accent-pressed | #9DD72F | active:bg-accent-pressed | Pressed |
| border | #2D333B | border-border | Dividers/cards |
| input-border | #626B78 | border-input-border | Interactive outlines |
| success | #22C55E | text-success | Success |
| danger | #EF4444 | text-danger / bg-danger | Errors/delete |
| danger-hover | #F87171 | hover:bg-danger-hover | Delete hover |

Use dark text on lime and red filled buttons. Do not rely on color alone for status. Keep decorative gradients and glow out of the production UI. Use muted category tags (or lime tint), reserving solid lime for actions and selection.

### Tailwind configuration (`src/index.css`)

```css
@import "tailwindcss";
@theme {
  --font-sans: "Inter Variable", ui-sans-serif, system-ui, sans-serif;
  --color-background: #0D0F12;
  --color-surface: #191D23;
  --color-elevated: #22272E;
  --color-foreground: #F8FAFC;
  --color-muted: #9CA3AF;
  --color-accent: #B5F23D;
  --color-accent-hover: #C4F568;
  --color-accent-pressed: #9DD72F;
  --color-border: #2D333B;
  --color-input-border: #626B78;
  --color-success: #22C55E;
  --color-danger: #EF4444;
  --color-danger-hover: #F87171;
  --shadow-card: 0 2px 8px rgb(0 0 0 / 20%);
  --shadow-elevated: 0 8px 24px rgb(0 0 0 / 30%);
  --shadow-modal: 0 16px 48px rgb(0 0 0 / 45%);
}
@layer base {
  :root { color-scheme: dark; }
  body { @apply bg-background text-foreground font-sans antialiased; min-height: 100dvh; margin: 0; }
  button:not(:disabled) { cursor: pointer; }
  button:focus-visible, a:focus-visible {
    @apply outline-none ring-2 ring-accent ring-offset-2 ring-offset-background;
  }
  ::selection { @apply bg-accent text-background; }
}
```

Install in an existing React/Vite project:

```sh
npm install tailwindcss @tailwindcss/vite @fontsource-variable/inter lucide-react
```

Add `tailwindcss()` from `@tailwindcss/vite` to the Vite plugins alongside `react()`. Import `@fontsource-variable/inter` and `./index.css` in `main.jsx`.

## 3. Typography

| Role | Size / line height | Classes |
|---|---|---|
| Wordmark | 36/40px | text-4xl font-extrabold italic |
| Page heading | 28/36px; desktop 32/40 | text-[28px] leading-9 font-bold lg:text-[32px] lg:leading-10 |
| Section heading | 20/28px | text-xl font-semibold |
| Card heading | 16/24px | text-base font-semibold |
| Body | 14/20px | text-sm |
| Input | 16/24px | text-base font-medium |
| Label | 14/20px | text-sm font-medium |
| Caption/nav | 12/16px | text-xs text-muted |
| Large total | 40/44px | text-[40px] leading-[44px] font-bold tabular-nums |
| Set values | 24/32px | text-2xl font-semibold tabular-nums |
| Unit | 14/20px | text-sm text-muted |

Wordmark: Rep in foreground, Log in accent. Tagline in muted text. Use tabular numerals for all changing measurements. Avoid truncating important totals; allow wrapping or responsive sizing.

## 4. Spacing, radii and elevation

4px base grid: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px (`gap-1`, `gap-2`, `gap-3`, `gap-4`, `gap-5`, `gap-6`, `gap-8`, `gap-10`, `gap-12`, `gap-16`).

| Role | Value | Classes |
|---|---|---|
| Page padding | 16px mobile / 32px desktop | px-4 lg:px-8 |
| Card padding | 16/24px | p-4 lg:p-6 |
| Card gap | 16px | gap-4 |
| Section gap | 24–32px | space-y-6 / space-y-8 |
| Form gap | 16px | space-y-4 |
| Small radius | 6px | rounded-md |
| Checkbox radius | 8px | rounded-lg |
| Input/button radius | 12px | rounded-xl |
| Card radius | 16px | rounded-2xl |
| Dialog radius | 24px | rounded-3xl |
| Pill radius | full | rounded-full |
| Card shadow | 0 2px 8px black 20% | shadow-card |
| Elevated shadow | 0 8px 24px black 30% | shadow-elevated |
| Modal shadow | 0 16px 48px black 45% | shadow-modal |
| Touch target | at least 48×48px | min-h-12 min-w-12 |

## 5. Component styling

Class strings below are composable; combine the base with the appropriate variant.

### Buttons

Base: `inline-flex items-center justify-center gap-2 min-h-12 px-4 rounded-xl text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-40 disabled:cursor-not-allowed`.

| Variant | Additional classes |
|---|---|
| Primary | bg-accent text-background hover:bg-accent-hover active:bg-accent-pressed |
| Secondary | bg-surface border border-input-border text-foreground hover:bg-elevated |
| Ghost | bg-transparent text-accent hover:bg-surface |
| Danger | bg-danger text-background hover:bg-danger-hover |
| Icon | size-12 p-0 |
| Large | min-h-[52px] text-base |
| Full width | w-full |

Repeat can use primary on history cards, secondary on active logging screens so Add exercise remains the main action. Logout is secondary, not destructive. Icons: 20px (`size-5`); icon-only buttons require accessible names.

### Inputs and filters

Base: `w-full min-w-0 min-h-[52px] px-4 bg-surface border border-input-border rounded-xl text-base text-foreground placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:opacity-40`.

- Label: `block mb-2 text-sm font-medium`.
- Error: `border-danger focus:border-danger focus:ring-danger/20`; message `mt-1 text-sm text-danger` with error icon.
- Helper: `mt-1 text-xs text-muted`.
- Numeric: `text-2xl font-semibold text-center tabular-nums`; use numeric inputMode for reps, decimal for weight.
- Search: leading search icon, `pl-12`; clear button with 48px target.
- Password: trailing visibility button, `pr-12`.
- Date/select: same field styling; visible label and chevron/calendar icon.
- Notes: `min-h-24 py-3 resize-y`.
- Filter controls: `min-h-12 rounded-xl border border-input-border bg-surface px-3 text-sm`; wrap on mobile.

### Cards and lists

Base: `bg-surface border border-border rounded-2xl p-4 lg:p-6 shadow-card`.

- Stat: `flex flex-col gap-2`; muted label, large numeric value, smaller unit.
- Workout: `flex flex-col gap-3`; name, date, total and optional Repeat.
- List row: `flex items-center gap-3 min-h-12 py-3 border-b border-border last:border-b-0`.
- Exercise card: `flex gap-3` on mobile; `lg:flex-col` on desktop; optional thumbnail `object-cover rounded-lg`.
- Category tag: `inline-flex w-fit rounded-full bg-accent/10 text-accent px-2 py-1 text-xs font-medium`.
- Desktop table: `w-full text-left text-sm`; headings `text-xs text-muted`; cells `px-4 py-3`; rows `border-b border-border`.

### Tabs and unit selector

Container: `flex gap-1 p-1 bg-surface border border-border rounded-xl`.
Option: `flex-1 min-h-12 px-3 rounded-lg text-sm font-semibold`.
Active: `bg-accent text-background`; inactive: `text-muted hover:text-foreground`.
Use History/My workouts tabs and kg/lb segmented options. Use appropriate tab semantics for panels and radio semantics for units.

### Switch (generic reusable primitive)

Track: `relative w-[52px] h-7 rounded-full transition-colors` inside a 48px minimum hit area. On `bg-accent`; off `bg-input-border`. Thumb: `absolute top-[3px] left-[3px] size-[22px] rounded-full transition-transform`; on `translate-x-6 bg-background`; off `translate-x-0 bg-foreground`. Use switch semantics. No additional settings are implied.

### Set rows and checkboxes

Mobile: use two lines rather than squeezing all controls into a narrow table. First line: set number, reps, weight, completed checkbox; second line: unit selector and edit/delete actions. Example first-line grid: `grid grid-cols-[32px_minmax(0,1fr)_minmax(0,1fr)_48px] gap-2 items-center`. Second line: `flex flex-wrap items-center justify-end gap-2`. Desktop: `lg:grid lg:grid-cols-[48px_1fr_1fr_100px_100px_112px] lg:items-center lg:gap-3` with unit and actions placed in corresponding columns.

Row: `rounded-lg border border-border bg-surface p-2`; completed `bg-accent/5 border-accent/25`. Numeric fields `min-w-0 w-full h-12 bg-background border border-input-border rounded-lg text-xl font-semibold text-center tabular-nums`. Checkbox hit area `size-12 flex items-center justify-center`; visual box `size-8 rounded-lg border border-input-border`; checked `bg-accent border-accent text-background` with check icon. Each set has edit/delete controls and accessible labels identifying the set.

### Modal and mobile sheet

Backdrop: `fixed inset-0 z-50 bg-black/70 backdrop-blur-sm`.
Desktop wrapper: `fixed inset-0 z-50 flex items-center justify-center p-4`.
Panel: `w-full max-w-md max-h-[90dvh] overflow-y-auto bg-surface border border-border rounded-3xl p-6 shadow-modal`.
Mobile add-to-workout sheet: `fixed inset-x-0 bottom-0 z-50 rounded-t-3xl bg-surface p-4 pb-[max(16px,env(safe-area-inset-bottom))] max-h-[90dvh] overflow-y-auto` (switch to centered modal at lg).
Actions: `grid grid-cols-2 gap-3 mt-6`; use full-width stacked buttons if needed. Trap focus, restore it on close, support Escape and accessible dialog labels. Delete confirmation is centered on both sizes.

### Feedback and loading

Success alert: `flex items-center gap-3 rounded-xl border border-success/40 bg-success/10 p-3 text-sm text-foreground`; green check icon; role=status.
Error alert: `flex items-center gap-2 text-sm text-danger`; announce relevant errors, associate field errors with inputs.
Skeleton: `rounded-xl bg-elevated animate-pulse motion-reduce:animate-none`; preserve expected row/card dimensions, mark region aria-busy, provide accessible loading text.
Empty state: `flex flex-col items-center text-center gap-4 py-12 px-4`; icon `size-12 text-muted`, heading `text-xl font-semibold`, description `text-sm text-muted`, primary CTA.
Video: `aspect-video w-full overflow-hidden rounded-xl bg-surface`; responsive iframe with descriptive title; credit beneath player. Missing video uses same container with muted play icon and exact fallback text.

## 6. Responsive layout and navigation

Breakpoints: sm 640px, md 768px, lg 1024px, xl 1280px, 2xl 1536px. Mobile-first defaults. At lg switch from bottom navigation to top navbar.

Main container: `w-full max-w-[1280px] mx-auto px-4 md:px-6 lg:px-8 py-6 lg:py-8 pb-[calc(96px+env(safe-area-inset-bottom))] lg:pb-8`.

Mobile BottomNav: `fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-border grid grid-cols-4 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] lg:hidden`. Items `flex flex-col items-center justify-center gap-1 min-h-12 text-xs font-medium`. Active `text-accent`, inactive `text-muted`. Use aria-current=page.

Desktop NavBar: `hidden lg:flex sticky top-0 z-40 h-[72px] items-center bg-surface border-b border-border px-8`. Active link `text-accent border-b-2 border-accent`; inactive `text-muted`. Wordmark left, navigation right. No sidebar.

Navigation order: Dashboard (LayoutDashboard), Workouts (Dumbbell), Exercises (Library or BookOpen; choose one consistently), Account (UserRound). Hide authenticated navigation on login/register.

Responsive grids: stats `grid grid-cols-1 sm:grid-cols-3 gap-4` (mobile may use a compact two-plus-one arrangement if totals fit); library `grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4`; dashboard sections `grid grid-cols-1 lg:grid-cols-2 gap-6`. Forms `w-full max-w-md mx-auto`; workout detail `w-full max-w-5xl mx-auto`.

## 7. Screen specifications

| Screen | Content and behavior |
|---|---|
| Login | Wordmark/tagline, email/password, Log in, New here? Create an account; invalid credentials: “Invalid email or password”. |
| Register | Same branding, email/password, Create account, Already have an account? Log in; field error: “This password is too short”. |
| Dashboard | Welcome back; workouts this week, weight lifted this week, workouts this month; last workout with date/total/Repeat; personal records with weight × reps; five recent workouts; optional eight-week volume chart labeled stretch in design documentation. |
| Workouts: History | Newest first; name/date/total; date filter; + New workout. |
| Workouts: My workouts | Each distinct workout name once, latest performed date, Repeat; derive from history, not a separate routine feature. |
| New workout | Required name (Push, Legs, Travel – Upper body), date defaults to user's local today, optional notes, Save/Cancel; “Name is required”. Full page mobile, modal desktop. |
| Workout detail | Name/date/notes, running total, Repeat workout/Edit/Delete; grouped exercise sets, reps/weight/unit/completed, edit/delete set, form video link, + Add set and + Add exercise. |
| Exercise library | Search exercises…, category (Arms, Legs, Chest, Back, Shoulders, Abs), muscle and equipment filters; mobile list, desktop grid; name/category/muscles/equipment. Loading and No exercises found states. |
| Exercise detail | Name/category, muscles/equipment, YouTube player, video title and Video by channel name; “No video found for this exercise”; Add to workout. |
| Add to workout | Select existing dated workout, reps, weight, kg/lb; confirm or cancel. Mobile sheet, desktop modal. |
| Account | Editable email, new password, preferred kg/lb, Save changes, “Your account was updated”; separated Log out. |
| Empty dashboard | “Log your first workout”, primary + New workout. |
| Empty workouts | “No workouts yet”, primary + New workout. |
| Delete confirmation | “Delete this workout? Its sets will be deleted too.” Cancel and red Delete. |
| Loading | Skeleton cards/rows and accessible loading message. |

Auth screens may use a restrained decorative gym photograph; ensure text contrast and keep the form independent of the image. No device status bars or browser chrome in production components. Do not implement extra controls merely because they appear in illustrative mockups.

## 8. Reusable React components

| Component | Responsibility |
|---|---|
| Button | Shared primary, secondary, ghost and danger actions. |
| IconButton | Accessible icon-only action with a 48px target. |
| Input | Labeled text/email field with validation. |
| PasswordInput | Password field with visibility control. |
| NumberInput | Numeric reps or weight entry. |
| SearchInput | Exercise search and clear action. |
| Select | Labeled dropdown for filters and workout selection. |
| DateInput | Date entry and calendar control. |
| TextArea | Optional workout notes. |
| Card | Standard rounded surface container. |
| StatCard | Label, prominent statistic and optional unit. |
| WorkoutCard | Workout summary and optional Repeat action. |
| WorkoutListItem | History or distinct-name workout row. |
| ExerciseCard | Exercise thumbnail, name, category, muscles and equipment. |
| CategoryTag | Compact exercise category label. |
| ExerciseSection | Exercise heading, video link, set rows and Add set. |
| SetRow | Set number, reps, weight, unit, completion and edit/delete. |
| PersonalRecordItem | Exercise and best recorded weight × reps. |
| Tabs | Accessible History/My workouts tab selection. |
| UnitSelector | Explicit kg/lb segmented control. |
| Toggle | Generic accessible on/off switch. |
| Checkbox | Accessible set completion control. |
| FilterBar | Category, muscle, equipment or date filters as appropriate. |
| Modal | Accessible centered dialog shell. |
| BottomSheet | Mobile dialog variant for adding exercises to workouts. |
| ConfirmModal | Destructive action confirmation. |
| WorkoutForm | Shared create/edit workout metadata form. |
| AddToWorkoutForm | Workout selection and initial set values. |
| BottomNav | Four mobile navigation destinations. |
| NavBar | Desktop top navigation. |
| PageHeader | Page heading, back link and optional actions. |
| VideoEmbed | Responsive YouTube player, title, credit and missing-video fallback. |
| EmptyState | Contextual empty message and optional CTA. |
| SkeletonCard | Loading placeholder matching content dimensions. |
| Alert | Accessible success/error feedback. |
| WeeklyVolumeChart | Optional eight-week volume chart (stretch). |
| AuthLayout | Shared responsive login/register layout. |
| AppLayout | Authenticated shell with responsive navigation. |

Suggested folders: `src/components/ui`, `layout`, `dashboard`, `workouts`, `exercises`, `src/pages`, `src/hooks`, `src/services`, `src/utils`. Keep reusable styles in components and design tokens in `src/index.css`.

## 9. Sitemap and navigation flows

Proposed React Router paths (implementation defaults, not existing routes):

```mermaid
flowchart TD
  L[Login /login] <--> R[Register /register]
  L -->|Success| D[Dashboard /dashboard]
  R -->|Success| D
  D <--> W[Workouts /workouts]
  D <--> E[Exercise library /exercises]
  D <--> A[Account /account]
  W --- H[History tab]
  W --- M[My workouts tab]
  D -->|Recent or last workout| WD[Workout detail /workouts/:id]
  H --> WD
  M -->|Repeat| WD
  D -->|Repeat| WD
  D -->|First workout| N[New workout]
  H -->|New workout| N
  N -->|Save| WD
  WD -->|Edit| F[Edit workout]
  F -->|Save or cancel| WD
  WD -->|Repeat creates new workout| WD
  WD -->|Delete| C[Confirm delete]
  C -->|Cancel| WD
  C -->|Confirm| H
  WD -->|Add exercise| E
  E --> ED[Exercise detail /exercises/:id]
  WD -->|Form video| ED
  ED -->|Add to workout| AF[Add to workout form]
  AF -->|Save| WD
  AF -->|Cancel| ED
  A -->|Log out| L
```

All four authenticated top-level destinations are mutually reachable through persistent navigation. New/edit/add/delete dialogs are contextual UI states, not necessarily routes. Suggested mobile new-workout route: `/workouts/new`; desktop may render it as a route-backed modal. Preserve the selected workout when opening the library from workout detail. Back returns to the originating screen. Empty/loading/error states belong to their parent screen, not separate routes. Authenticated routes require a valid session.

## 10. Interaction and data rules

- Save a new workout before opening its detail. Cancel returns to the originating screen without creating a workout.
- Add set copies previous reps, weight and unit, but starts unchecked. First set defaults must be chosen by the implementation team or entered by the user.
- Add exercise opens the library in workout context; adding from exercise detail creates an unchecked initial set in the selected workout.
- Repeat creates a new dated workout from the selected/latest matching workout, copies exercises and set values, resets completion, and preserves original history. Default date is local today.
- Running volume is sum of reps × weight for completed sets only, normalized to one unit. Display kg/lb using the account preference; retain original set units and canonical weight internally. Unit changes must not silently reinterpret existing weights. Use consistent rounding for display.
- Dashboard totals use completed sets and dated workouts; proposed week starts Monday in user's local timezone. Count saved workouts with completed sets for dashboard statistics (confirm this product rule before implementation).
- Personal records: proposed highest completed set weight per exercise, breaking ties by reps. This is not estimated one-rep max.
- My workouts groups by normalized name (trim/case-insensitive), uses latest date, and repeats that record. No separate workout-plan feature.
- Delete workout removes its sets only after confirmation; cancel leaves data unchanged. Set deletion also requires confirmation or a safe undo mechanism (implementation choice).
- Email/password changes require backend validation and appropriate reauthentication/security checks. Never expose stored passwords. Use the actual backend password policy for validation; mockup minimum length is illustrative.
- Loading, empty, error and success states must reflect actual data/request outcomes. Prevent duplicate submissions while pending.
- Video metadata must come from the actual embedded video; no fabricated credits or unavailable video links.

## 11. Accessibility and QA

Target WCAG 2.2 AA; verify rather than assume compliance. Use semantic headings, native inputs, associated labels, visible keyboard focus, accessible icon names, status announcements and reduced-motion support. Maintain 48px touch targets and 16px minimum input text. Test contrast including disabled/hover/error states, keyboard navigation, modal focus, safe-area padding, mobile keyboards, 390px layout and 1440px layout. Ensure no horizontal overflow during set logging and no bottom navigation overlap. Test unit conversion, totals, repeat behavior, date filters, missing videos, failed saves and deletion.

## 12. Handoff decisions

Tailwind v4, Inter Variable, Lucide React, Monday week start, proposed route names, record definition and grouping normalization are implementation defaults. The compact mockup set tables are intentionally replaced with a two-line mobile pattern to protect touch targets. Example numbers/dates in generated mockups are not guaranteed internally consistent; production totals must be calculated. The stylesheet and class recipes are reference code, not a compiled or tested application. No extra features from generated imagery are authorized.
