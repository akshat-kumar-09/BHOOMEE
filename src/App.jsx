import { useState, useEffect } from "react";
import { AppProvider, useApp } from "./context/AppContext.jsx";
import Home from "./pages/Home.jsx";
import Global from "./pages/Global.jsx";
import Library from "./pages/Library.jsx";
import Playground from "./pages/Playground.jsx";
import You from "./pages/You.jsx";
import Zoo from "./pages/Zoo.jsx";
import TabBar from "./components/TabBar.jsx";
import { CITIES, USER_CITY } from "./data/cities.js";

function Shell() {
  const { cityId } = useApp();
  // #zoo opens the zoo directly, and brings you back to it if the phone
  // reloads the page while the camera is open.
  const [page, setPage] = useState(() => (window.location.hash === "#zoo" ? "zoo" : "home"));
  useEffect(() => {
    const { pathname, search } = window.location;
    window.history.replaceState(null, "", pathname + search + (page === "zoo" ? "#zoo" : ""));
    window.scrollTo(0, 0);
  }, [page]);

  const city = CITIES.find((c) => c.id === (cityId || USER_CITY));

  return (
    <div style={{ minHeight: "100vh" }}>
      {/* Edge to edge, so it sits outside the padded column. */}
      {page === "zoo" && <Zoo onBack={() => setPage("home")} />}

      {/* Side padding grows into the notch area in landscape; bottom padding
          clears the fixed tab bar plus the home-indicator strip. */}
      <div
        style={{
          display: page === "zoo" ? "none" : "block",
          maxWidth: 680,
          margin: "0 auto",
          paddingTop: "calc(1.5rem + env(safe-area-inset-top, 0px))",
          paddingRight: "max(1.25rem, env(safe-area-inset-right, 0px))",
          paddingBottom: "calc(var(--tabbar-h) + 20px + env(safe-area-inset-bottom, 0px))",
          paddingLeft: "max(1.25rem, env(safe-area-inset-left, 0px))",
        }}
      >
        {/* Home / Global / You remount on switch for the 250ms cross-fade.
            Playground stays mounted (display toggle) to preserve the
            conversation and draft as the user tabs away and back. */}
        {page === "home" && <Home key="home" onZoo={() => setPage("zoo")} />}
        {page === "global" && <Global key="global" />}
        {page === "library" && <Library key="library" />}
        {page === "you" && <You key="you" />}

        <div style={{ display: page === "playground" ? "block" : "none" }}>
          <Playground
            city={city}
            onBack={() => setPage("home")}
            onSaved={() => setPage("home")}
          />
        </div>
      </div>

      <TabBar page={page} onChange={setPage} />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
