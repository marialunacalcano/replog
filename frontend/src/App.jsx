import { useEffect, useState } from "react";
import { Outlet, useLoaderData, useLocation, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import Wordmark from "./components/Wordmark.jsx";
import { buttonSecondary } from "./components/styles.js";
import { userLogOut } from "./utilities.jsx";

export default function App() {
  const [user, setUser] = useState(useLoaderData());
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect guard: logged out -> auth page; logged in on the auth page -> workouts
  useEffect(() => {
    const onAuthPage = location.pathname === "/";
    if (!user && !onAuthPage) {
      navigate("/");
    } else if (user && onAuthPage) {
      navigate("/workouts");
    }
  }, [user, location.pathname, navigate]);

  const handleLogOut = async () => {
    await userLogOut();
    setUser(null);
  };

  return (
    <>
      {user && (
        <header className="sticky top-0 z-40 bg-surface border-b border-border">
          <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-4 px-4 lg:px-8">
            <Wordmark />
            <div className="flex min-w-0 items-center gap-3">
              <span className="hidden truncate text-sm text-muted sm:inline">{user.email}</span>
              <button type="button" onClick={handleLogOut} className={buttonSecondary}>
                <LogOut aria-hidden="true" className="size-5" />
                Log out
              </button>
            </div>
          </div>
        </header>
      )}
      <main className="mx-auto w-full max-w-3xl px-4 py-6 lg:px-8 lg:py-8">
        <Outlet context={{ user, setUser }} />
      </main>
    </>
  );
}
