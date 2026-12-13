import { useEffect, useState } from "react";
import { Outlet, useLoaderData, useLocation, useNavigate, useNavigation } from "react-router-dom";
import { LogOut } from "lucide-react";
import LoadingList from "./components/LoadingList.jsx";
import Wordmark from "./components/Wordmark.jsx";
import { buttonSecondary } from "./components/styles.js";
import { userLogOut } from "./utilities.jsx";

export default function App() {
  const [user, setUser] = useState(useLoaderData());
  const navigate = useNavigate();
  const location = useLocation();
  const navigation = useNavigation();
  // Going to another page: show a skeleton while its loader runs.
  // (Same page with a new ?date= keeps the page and shows the skeleton in its list.)
  const changingPage = navigation.state === "loading" && navigation.location.pathname !== location.pathname;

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
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 lg:px-8">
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
      <main className="mx-auto w-full max-w-5xl px-4 py-6 lg:px-8 lg:py-8">
        {changingPage ? <LoadingList /> : <Outlet context={{ user, setUser }} />}
      </main>
    </>
  );
}
