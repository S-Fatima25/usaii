interface Props {
  value: number;
}

export const ConfidenceBar = ({ value }: Props) => {
  const pct = Math.round(value * 100);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <span style={{ fontSize: 10, color: "var(--color-text-muted)", fontFamily: "var(--font-display)" }}>
        AI {pct}%
      </span>
      <div
        style={{
          width: 40,
          height: 4,
          background: "var(--color-surface-2)",
          borderRadius: 2,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background:
              pct >= 90
                ? "var(--color-low)"
                : pct >= 70
                ? "var(--color-medium)"
                : "var(--color-high)",
            borderRadius: 2,
            transition: "width 300ms ease",
          }}
        />
      </div>
    </div>
  );
};
