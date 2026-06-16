import { useEffect } from "react";
import { useAppStore } from "@/store/useAppStore";

export const useKeyboardShortcuts = () => {
  const toggleUi = useAppStore((s) => s.toggleUi);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === "f") toggleUi("showFilter");
      if (key === "m") toggleUi("showMap");
      if (key === "e") {
        const { posts } = useAppStore.getState();
        const blob = new Blob([JSON.stringify(posts, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `reliefradar-export-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [toggleUi]);
};
