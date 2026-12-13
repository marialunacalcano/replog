import { useEffect, useState } from "react";
import { Outlet, useLoaderData, useLocation, useNavigate, useNavigation } from "react-router-dom";
import BottomNav from "./components/BottomNav.jsx";
import LoadingList from "./components/LoadingList.jsx";
import NavBar from "./components/NavBar.jsx";
import { userLogOut } from "./utilities.jsx";

export default function App() {
  const [user, setUser] = useState(useLoaderData());
  const navigate = useNavigate();
  const location = useLocation();
  const navigation = useNavigation();
  const onAuthPage = location.pathname === "/";
  // Going to another page: show a skeleton while its loader runs.
  // (Same page with new search params keeps the page and shows the skeleton in its list.)
  const changingPage = navigation.state === "loading" && navigation.location.pathname !== location.pathname;

  // Redirect guard: logged out -> auth page; logged in on the auth page -> dashboard
  useEffect(() => {
    if (!user && !onAuthPage) {
      navigate("/");
    } else if (user && onAuthPage) {
      navigate("/dashboard");
    }
  }, [user, onAuthPage, navigate]);

  const handleLogOut = async () => {
    await userLogOut();
    setUser(null);
  };

  // A logged-out visitor on a private page sees nothing for the moment before the guard redirects
  const showPage = user || onAuthPage;
  // The auth page fills the whole screen with its photo, so only the app pages get the centered column.
  // The bottom padding keeps the last item above the phone's bottom navigation.
  const mainStyle = user ? "mx-auto w-full max-w-5xl px-4 pt-6 pb-[calc(96px+env(safe-area-inset-bottom))] lg:px-8 lg:pt-8 lg:pb-8" : "";

  return (
    <>
      {user && <NavBar onLogOut={handleLogOut} />}
      <main className={mainStyle}>
        {changingPage ? <LoadingList /> : showPage && <Outlet context={{ user, setUser, logOut: handleLogOut }} />}
      </main>
      {user && <BottomNav />}
    </>
  );
}
