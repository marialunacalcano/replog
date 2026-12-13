import { NavLink } from "react-router-dom";
import { navLinks } from "./navLinks.js";

// Phone navigation fixed to the bottom of the screen (hidden from lg up, where NavBar shows the links)
export default function BottomNav() {
  return (
    <nav aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-surface pt-2 pb-[max(8px,env(safe-area-inset-bottom))] lg:hidden">
      {navLinks.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} className={({ isActive }) =>
          `flex min-h-12 flex-col items-center justify-center gap-1 text-xs font-medium ${isActive ? "text-accent" : "text-muted hover:text-foreground"}`}>
          <Icon aria-hidden="true" className="size-6" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
