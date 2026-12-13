import { NavLink } from "react-router-dom";
import { LogOut } from "lucide-react";
import Wordmark from "./Wordmark.jsx";
import { navLinks } from "./navLinks.js";
import { buttonSecondary, iconButton } from "./styles.js";

const linkBase = "inline-flex h-[72px] items-center gap-2 border-b-2 px-2 text-sm font-semibold transition-colors";

// Top bar on every size. Desktop: wordmark, the four links and Log out.
// Phone: wordmark and a Log out icon (the links are in BottomNav).
// NavLink adds aria-current="page" to the active link by itself.
export default function NavBar({ onLogOut }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-6 px-4 lg:h-[72px] lg:px-8">
        <Wordmark />
        <nav aria-label="Main" className="hidden flex-1 justify-end gap-6 lg:flex">
          {navLinks.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) =>
              `${linkBase} ${isActive ? "border-accent text-accent" : "border-transparent text-muted hover:text-foreground"}`}>
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </NavLink>
          ))}
        </nav>
        {/* Hidden by a wrapper: buttonSecondary's own inline-flex would beat a "hidden" class */}
        <div className="hidden lg:block">
          <button type="button" onClick={onLogOut} className={buttonSecondary}>
            <LogOut aria-hidden="true" className="size-5" />
            Log out
          </button>
        </div>
        <button type="button" onClick={onLogOut} aria-label="Log out" className={`${iconButton} -mr-3 lg:hidden`}>
          <LogOut aria-hidden="true" className="size-5" />
        </button>
      </div>
    </header>
  );
}
