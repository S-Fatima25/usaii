import { SearchBar } from "@/components/shared/SearchBar";
import { FilterPanel } from "@/components/shared/FilterPanel";
import { useAppStore } from "@/store/useAppStore";
import { Filter, Download, Map as MapIcon, PlusCircle } from "lucide-react";
import { usePosts } from "@/hooks/usePosts";

export const TopBar = () => {
  const showFilter = useAppStore((s) => s.ui.showFilter);
  const toggleUi = useAppStore((s) => s.toggleUi);
  const { filtered } = usePosts();

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reliefradar-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      style={{
        background: "var(--color-bg)",
        borderBottom: "1px solid var(--color-border)",
        padding: "var(--space-4)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)", marginBottom: showFilter ? 12 : 0 }}>
        <SearchBar />
        <button
          onClick={() => toggleUi("showFilter")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 12px",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--color-border)",
            background: showFilter ? "var(--color-surface-2)" : "var(--color-surface)",
            color: "var(--color-text-secondary)",
            fontSize: 12,
            cursor: "pointer",
          }}
        >
          <Filter size={14} />
          Filters
        </button>
        <button
          onClick={() => toggleUi("showMap")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 12px",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--color-border)",
            background: "var(--color-surface)",
            color: "var(--color-text-secondary)",
            fontSize: 12,
            cursor: "pointer",
          }}
        >
          <MapIcon size={14} />
          Map
        </button>
        <button
          onClick={handleExport}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 12px",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--color-border)",
            background: "var(--color-surface)",
            color: "var(--color-text-secondary)",
            fontSize: 12,
            cursor: "pointer",
          }}
        >
          <Download size={14} />
          Export
        </button>
        <button
          onClick={() => alert("Manual classification modal would open here.")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 12px",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--color-accent)",
            background: "var(--color-accent-dim)",
            color: "var(--color-accent)",
            fontSize: 12,
            cursor: "pointer",
            marginLeft: "auto",
          }}
        >
          <PlusCircle size={14} />
          Analyze URL
        </button>
      </div>
      {showFilter && <FilterPanel />}
    </div>
  );
};
