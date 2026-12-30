import { useState } from "react";
import { AppProvider, useApp } from "./context/AppContext.jsx";
import Home from "./pages/Home.jsx";
import Global from "./pages/Global.jsx";
import Library from "./pages/Library.jsx";
import Playground from "./pages/Playground.jsx";
import You from "./pages/You.jsx";
import TabBar from "./components/TabBar.jsx";
import { CITIES, USER_CITY } from "./data/cities.js";

function Shell() {
  const { cityId } = useApp();
  const [page, setPage] = useState("home");
  const [topic, setTopic] = useState(null); // something found on a walk, to talk about

  const askJane = (name, visit, lesson) => {
    setTopic({ at: Date.now(), name, visit, lesson });
    setPage("playground");
  };

  const city = CITIES.find((c) => c.id === (cityId || USER_CITY));

  return (
    <div style={{ minHeight: "100vh" }}>
      {/* Side padding grows into the notch area in landscape; bottom padding
          clears the fixed tab bar plus the home-indicator strip. */}
      <div
        style={{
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
        {page === "home" && <Home key="home" onAskJane={askJane} />}
        {page === "global" && <Global key="global" />}
        {page === "library" && <Library key="library" />}
        {page === "you" && <You key="you" />}

        <div style={{ display: page === "playground" ? "block" : "none" }}>
          <Playground
            city={city}
            topic={topic}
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
