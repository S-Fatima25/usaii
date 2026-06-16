import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { useLiveFeed } from "@/hooks/useLiveFeed";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";

export const Layout = () => {
  useLiveFeed();
  useKeyboardShortcuts();

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <TopBar />
        <main style={{ flex: 1, overflow: "auto" }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};
