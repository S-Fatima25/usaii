import { Search } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";

export const SearchBar = () => {
  const query = useAppStore((s) => s.filters.query);
  const setFilter = useAppStore((s) => s.setFilter);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-md)",
        padding: "6px 12px",
        flex: 1,
        maxWidth: 400,
      }}
    >
      <Search size={14} color="var(--color-text-muted)" />
      <input
        type="text"
        placeholder="Search posts, locations, keywords..."
        value={query}
        onChange={(e) => setFilter("query", e.target.value)}
        style={{
          background: "transparent",
          border: "none",
          outline: "none",
          color: "var(--color-text-primary)",
          fontSize: 13,
          width: "100%",
        }}
      />
    </div>
  );
};
