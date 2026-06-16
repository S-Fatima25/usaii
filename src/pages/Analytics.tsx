import { StatsBar } from "@/components/analytics/StatsBar";
import { ClassificationDonut } from "@/components/analytics/ClassificationDonut";
import { UrgencyHistogram } from "@/components/analytics/UrgencyHistogram";
import { TrendingKeywords } from "@/components/analytics/TrendingKeywords";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useAppStore } from "@/store/useAppStore";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { classificationColor } from "@/lib/utils";
import { Download } from "lucide-react";

export const Analytics = () => {
  const analytics = useAnalytics();
  const posts = useAppStore((s) => s.posts);

  const handleExportCSV = () => {
    const headers = [
      "id",
      "platform",
      "timestamp",
      "classification",
      "urgency",
      "confidence",
      "location_mentioned",
      "text",
    ];
    const rows = posts.map((p) => [
      p.id,
      p.platform,
      p.timestamp,
      p.classification,
      p.urgency,
      p.confidence,
      p.location_mentioned,
      `"${(p.translated_text || p.text).replace(/"/g, "'")}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reliefradar-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ padding: "var(--space-4)", display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>Analytics</h1>
          <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
            Real-time pipeline metrics and classification statistics.
          </p>
        </div>
        <button
          onClick={handleExportCSV}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 14px",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--color-border)",
            background: "var(--color-surface)",
            color: "var(--color-text-secondary)",
            fontSize: 12,
            cursor: "pointer",
          }}
        >
          <Download size={14} />
          Export CSV
        </button>
      </div>

      <StatsBar />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "var(--space-4)" }}>
        <ClassificationDonut />
        <UrgencyHistogram />
        <TrendingKeywords />
      </div>

      <div
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-lg)",
          padding: "var(--space-4)",
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>24h signal timeline</div>
        <div style={{ height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={analytics.timeline}>
              <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "var(--color-text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "var(--color-text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  background: "var(--color-surface-2)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "var(--radius-md)",
                  color: "var(--color-text-primary)",
                }}
              />
              <Line
                type="monotone"
                dataKey="requests"
                stroke={classificationColor("RELIEF_REQUEST")}
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="offers"
                stroke={classificationColor("RELIEF_OFFER")}
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="informational"
                stroke={classificationColor("INFORMATIONAL")}
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
