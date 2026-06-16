import { useAnalytics } from "@/hooks/useAnalytics";
import { Activity, AlertTriangle, Gauge, ShieldCheck } from "lucide-react";

export const StatsBar = () => {
  const analytics = useAnalytics();
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        gap: "var(--space-4)",
        padding: "var(--space-4)",
      }}
    >
      <StatCard
        icon={<Activity size={18} color="var(--color-accent)" />}
        label="Posts analyzed"
        value={analytics.totalPosts}
        change={`+${analytics.totalChange}%`}
      />
      <StatCard
        icon={<AlertTriangle size={18} color="var(--color-critical)" />}
        label="Relief requests (24h)"
        value={analytics.requests24h}
        change={`+${analytics.requestChange}`}
      />
      <StatCard
        icon={<Gauge size={18} color="var(--color-high)" />}
        label="Avg. urgency"
        value={analytics.avgUrgency.toFixed(1)}
      />
      <StatCard
        icon={<ShieldCheck size={18} color="var(--color-low)" />}
        label="Avg. confidence"
        value={`${Math.round(analytics.avgConfidence * 100)}%`}
      />
    </div>
  );
};

const StatCard = ({
  icon,
  label,
  value,
  change,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  change?: string;
}) => (
  <div
    style={{
      background: "var(--color-surface)",
      border: "1px solid var(--color-border)",
      borderRadius: "var(--radius-lg)",
      padding: "var(--space-4)",
      display: "flex",
      flexDirection: "column",
      gap: 6,
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      {icon}
      <span style={{ fontSize: 11, color: "var(--color-text-muted)", fontWeight: 500 }}>{label}</span>
    </div>
    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
      <span style={{ fontSize: 24, fontWeight: 700, fontFamily: "var(--font-display)" }}>{value}</span>
      {change && (
        <span style={{ fontSize: 11, color: "var(--color-low)", fontFamily: "var(--font-display)" }}>
          {change}
        </span>
      )}
    </div>
  </div>
);
