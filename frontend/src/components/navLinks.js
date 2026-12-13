import { BookOpen, Dumbbell, LayoutDashboard, UserRound } from "lucide-react";

// The four pages in the navigation, in the order from DESIGN.md
export const navLinks = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/workouts", label: "Workouts", icon: Dumbbell },
  { to: "/exercises", label: "Exercises", icon: BookOpen },
  { to: "/account", label: "Account", icon: UserRound },
];
