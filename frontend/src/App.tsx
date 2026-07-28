import { Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "./components/AppShell";
import { GlobalShortcuts } from "./components/GlobalShortcuts";
import { ProjectDetail } from "./pages/ProjectDetail";
import { ProjectDirectory } from "./pages/ProjectDirectory";
import { Stats } from "./pages/Stats";
import { StartTimer } from "./pages/StartTimer";
import { TimerScreen } from "./pages/TimerScreen";
import { useTimerTitle } from "./hooks/useTimerTitle";
import { useStartTicker } from "./store/ticker";

function Shell({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

export function App() {
  // Single shared 1s heartbeat for every live clock in the app.
  useStartTicker();
  useTimerTitle();

  return (
    <>
      <GlobalShortcuts />
    <Routes>
      {/* Full-screen timer lives outside the shell chrome. */}
      <Route path="/timer" element={<TimerScreen />} />

      <Route
        path="/"
        element={
          <Shell>
            <ProjectDirectory />
          </Shell>
        }
      />
      <Route
        path="/stats"
        element={
          <Shell>
            <Stats />
          </Shell>
        }
      />
      <Route
        path="/start"
        element={
          <Shell>
            <StartTimer />
          </Shell>
        }
      />
      <Route
        path="/projects/:id"
        element={
          <Shell>
            <ProjectDetail />
          </Shell>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}
