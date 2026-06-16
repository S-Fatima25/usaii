import { useAnalytics } from "@/hooks/useAnalytics";

export const TrendingKeywords = () => {
  const analytics = useAnalytics();
  const max = Math.max(1, ...analytics.topKeywords.map((k) => k.count));

  return (
    <div
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-lg)",
        padding: "var(--space-4)",
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Trending keywords</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {analytics.topKeywords.map(({ word, count }) => (
          <div key={word} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, width: 90, color: "var(--color-text-secondary)" }}>{word}</span>
            <div
              style={{
                flex: 1,
                height: 6,
                background: "var(--color-surface-2)",
                borderRadius: 3,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${(count / max) * 100}%`,
                  height: "100%",
                  background: "var(--color-accent)",
                  borderRadius: 3,
                }}
              />
            </div>
            <span
              style={{
                fontSize: 10,
                color: "var(--color-text-muted)",
                fontFamily: "var(--font-display)",
                width: 24,
                textAlign: "right",
              }}
            >
              {count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
