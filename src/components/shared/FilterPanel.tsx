import { useAppStore } from "@/store/useAppStore";
import type { Classification, Platform, UrgencyLevel } from "@/types";
import { classificationColor, urgencyColor } from "@/lib/utils";

const platforms: Platform[] = ["Twitter/X", "Facebook", "Reddit", "RSS", "Manual"];
const classifications: Classification[] = ["RELIEF_REQUEST", "RELIEF_OFFER", "INFORMATIONAL", "NOISE"];
const urgencyLevels: UrgencyLevel[] = [5, 4, 3, 2, 1];

export const FilterPanel = () => {
  const filters = useAppStore((s) => s.filters);
  const setFilter = useAppStore((s) => s.setFilter);
  const toggleClassificationFilter = useAppStore((s) => s.toggleClassificationFilter);
  const resetFilters = useAppStore((s) => s.resetFilters);

  const toggleArray = <T,>(arr: T[], value: T) =>
    arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

  return (
    <div
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-lg)",
        padding: "var(--space-4)",
        marginBottom: "var(--space-4)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Filters</span>
        <button
          onClick={resetFilters}
          style={{
            fontSize: 11,
            color: "var(--color-text-muted)",
            background: "none",
            border: "none",
            cursor: "pointer",
          }}
        >
          Reset
        </button>
      </div>

      <FilterGroup label="Date range">
        {(["24h", "7d", "30d", "all"] as const).map((range) => (
          <Chip
            key={range}
            active={filters.dateRange === range}
            onClick={() => setFilter("dateRange", range)}
          >
            {range === "all" ? "All time" : `Last ${range}`}
          </Chip>
        ))}
      </FilterGroup>

      <FilterGroup label="Classification">
        {classifications.map((c) => (
          <Chip
            key={c}
            active={filters.classifications.includes(c)}
            onClick={() => toggleClassificationFilter(c)}
            color={classificationColor(c)}
          >
            {c.replace("_", " ")}
          </Chip>
        ))}
      </FilterGroup>

      <FilterGroup label="Urgency">
        {urgencyLevels.map((u) => (
          <Chip
            key={u}
            active={filters.urgency.includes(u)}
            onClick={() => setFilter("urgency", toggleArray(filters.urgency, u))}
            color={urgencyColor(u)}
          >
            U{u}
          </Chip>
        ))}
      </FilterGroup>

      <FilterGroup label="Platform">
        {platforms.map((p) => (
          <Chip
            key={p}
            active={filters.platforms.includes(p)}
            onClick={() => setFilter("platforms", toggleArray(filters.platforms, p))}
          >
            {p}
          </Chip>
        ))}
      </FilterGroup>

      <FilterGroup label="Status">
        {(["all", "unresolved", "resolved"] as const).map((r) => (
          <Chip
            key={r}
            active={filters.resolved === r}
            onClick={() => setFilter("resolved", r)}
          >
            {r[0].toUpperCase() + r.slice(1)}
          </Chip>
        ))}
      </FilterGroup>
    </div>
  );
};

const FilterGroup = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div style={{ marginBottom: 12 }}>
    <span style={{ fontSize: 11, color: "var(--color-text-muted)", display: "block", marginBottom: 6 }}>
      {label}
    </span>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{children}</div>
  </div>
);

const Chip = ({
  children,
  active,
  onClick,
  color,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
  color?: string;
}) => (
  <button
    onClick={onClick}
    style={{
      fontSize: 11,
      padding: "3px 8px",
      borderRadius: "var(--radius-sm)",
      border: "1px solid",
      cursor: "pointer",
      background: active ? color || "var(--color-accent)" : "transparent",
      borderColor: color || "var(--color-border)",
      color: active ? "#0F1117" : color || "var(--color-text-secondary)",
      fontWeight: active ? 600 : 400,
    }}
  >
    {children}
  </button>
);
