import { motion } from "framer-motion";
import { X } from "lucide-react";
import { urgencyColor } from "@/lib/utils";

interface Props {
  reasoning: string;
  confidence: number;
  sentimentScore: number;
  sentimentLabel: string;
  keywordsMatched: { word: string; tier: number }[];
  onClose: () => void;
}

export const ExplainabilityDrawer = ({
  reasoning,
  confidence,
  sentimentScore,
  sentimentLabel,
  keywordsMatched,
  onClose,
}: Props) => {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      style={{
        marginTop: 12,
        background: "var(--color-surface-2)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-md)",
        padding: "var(--space-4)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--color-text-primary)" }}>
          Why was this flagged?
        </span>
        <button
          onClick={onClose}
          style={{ background: "none", border: "none", color: "var(--color-text-muted)", cursor: "pointer" }}
        >
          <X size={14} />
        </button>
      </div>
      <p style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 12 }}>{reasoning}</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
        <Metric label="AI confidence" value={`${Math.round(confidence * 100)}%`} />
        <Metric
          label="Sentiment"
          value={`${sentimentLabel} (${sentimentScore.toFixed(2)})`}
        />
      </div>

      <div>
        <span style={{ fontSize: 11, color: "var(--color-text-muted)", display: "block", marginBottom: 6 }}>
          Matched keywords
        </span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {keywordsMatched.map(({ word, tier }) => (
            <span
              key={word}
              style={{
                fontSize: 11,
                padding: "2px 8px",
                borderRadius: 3,
                color: urgencyColor(tier),
                background: `${urgencyColor(tier)}1A`,
                border: `1px solid ${urgencyColor(tier)}33`,
              }}
            >
              {word} (T{tier})
            </span>
          ))}
        </div>
      </div>

      <p style={{ fontSize: 11, color: "var(--color-text-muted)", marginTop: 12, fontStyle: "italic" }}>
        This output is advisory. A human aid worker should verify before any action is taken.
      </p>
    </motion.div>
  );
};

const Metric = ({ label, value }: { label: string; value: string }) => (
  <div style={{ background: "var(--color-surface)", borderRadius: "var(--radius-sm)", padding: 8 }}>
    <div style={{ fontSize: 10, color: "var(--color-text-muted)", marginBottom: 2 }}>{label}</div>
    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--color-text-primary)", fontFamily: "var(--font-display)" }}>
      {value}
    </div>
  </div>
);
